(() => {
  const cfg = window.FRONTIER_CONFIG || {};
  const hasSupabase = !!(
    window.supabase &&
    cfg.SUPABASE_URL &&
    cfg.SUPABASE_ANON_KEY &&
    !String(cfg.SUPABASE_URL).includes("COLE_AQUI") &&
    !String(cfg.SUPABASE_ANON_KEY).includes("COLE_AQUI")
  );

  const client = hasSupabase ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const LOCAL_ACCOUNTS_KEY = "frontier_local_accounts_v1";
  const LOCAL_SESSION_KEY = "frontier_local_session_v1";
  const LOCAL_ITERATIONS = 600000;

  function encodeEmail(email) {
    return btoa(unescape(encodeURIComponent(email.toLowerCase()))).replace(/=/g, "");
  }
  function dataKey(email) {
    return "frontier_data_v5_" + encodeEmail(email);
  }
  function blankState() {
    return { projects: [], finance: [], accounts: [], notes: [], noteFolders: [], pets: [], calendar: [], vehicles: [], studySessions: [], books: [], habits: [], habitLogs: [], notifications: [], debts: [] };
  }
  function localCrypto() {
    if (!window.crypto?.subtle || !window.crypto.getRandomValues) {
      throw new Error("A proteção de senhas requer um navegador atualizado com HTTPS ou localhost.");
    }
    return window.crypto;
  }

  function hex(bytes) {
    return Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  }

  async function derivePassword(password, salt) {
    const { subtle } = localCrypto();
    const key = await subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await subtle.deriveBits({
      name: "PBKDF2", hash: "SHA-256", salt, iterations: LOCAL_ITERATIONS
    }, key, 256);
    return hex(new Uint8Array(bits));
  }

  async function createCredential(password) {
    if (typeof password !== "string" || !password) throw new Error("Senha local inválida.");
    const salt = localCrypto().getRandomValues(new Uint8Array(16));
    return {
      version: 1, algorithm: "PBKDF2-SHA256", iterations: LOCAL_ITERATIONS,
      salt: hex(salt), hash: await derivePassword(password, salt)
    };
  }

  function validCredential(c) {
    return c?.version === 1 && c.algorithm === "PBKDF2-SHA256" && c.iterations === LOCAL_ITERATIONS
      && typeof c.salt === "string" && /^[a-f0-9]{32}$/.test(c.salt)
      && typeof c.hash === "string" && /^[a-f0-9]{64}$/.test(c.hash);
  }

  async function matchesCredential(c, password) {
    if (!validCredential(c) || typeof password !== "string" || !password) return false;
    const salt = Uint8Array.from(c.salt.match(/../g), pair => parseInt(pair, 16));
    const hash = await derivePassword(password, salt);
    let difference = 0;
    for (let i = 0; i < hash.length; i++) difference |= hash.charCodeAt(i) ^ c.hash.charCodeAt(i);
    return difference === 0;
  }

  async function localAccounts() {
    const original = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (original === null) return {};
    let accounts;
    try {
      accounts = JSON.parse(original);
      if (!accounts || typeof accounts !== "object" || Array.isArray(accounts)) throw new Error();
    } catch {
      throw new Error("Não foi possível ler as contas locais. Os dados foram preservados.");
    }

    // Migre também contas sem sessão. Só substitua o registro depois de proteger todas.
    let changed = false;
    for (const account of Object.values(accounts)) {
      if (!account || !Object.hasOwn(account, "password")) continue;
      if (!Object.hasOwn(account, "credential")) {
        account.credential = await createCredential(account.password);
      } else if (!validCredential(account.credential)) {
        throw new Error("Credencial local inválida. Os dados foram preservados.");
      }
      delete account.password;
      changed = true;
    }
    if (changed) {
      if (localStorage.getItem(LOCAL_ACCOUNTS_KEY) !== original) {
        throw new Error("As contas locais mudaram em outra aba. Tente novamente.");
      }
      saveLocalAccounts(accounts);
    }
    return accounts;
  }
  function saveLocalAccounts(accounts) {
    try {
      localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch {
      throw new Error("Não foi possível salvar as contas locais. Confira o armazenamento do navegador e tente novamente.");
    }
  }

  const api = {
    mode: hasSupabase ? "supabase" : "local",
    client,
    blankState,

    async register({name,email,password}) {
      email = email.trim().toLowerCase();
      if (hasSupabase) {
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: { data: { display_name: name } }
        });
        if (error) throw error;
        return { user: data.user, session: data.session, needsConfirmation: !data.session };
      }
      const credential = await createCredential(password);
      const accounts = await localAccounts();
      if (Object.hasOwn(accounts, email)) throw new Error("Já existe uma conta local com este e-mail.");
      accounts[email] = { name, credential, preferences: { display_name: name, week_start: "sunday", theme: "dark", default_page: "dashboard" } };
      saveLocalAccounts(accounts);
      localStorage.setItem(dataKey(email), JSON.stringify(blankState()));
      localStorage.setItem(LOCAL_SESSION_KEY, email);
      return { user: { id: encodeEmail(email), email, user_metadata: { display_name: name } }, session: { local: true } };
    },

    async login({email,password}) {
      email = email.trim().toLowerCase();
      if (hasSupabase) {
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        return data;
      }
      const accounts = await localAccounts();
      const a = accounts[email];
      if (!await matchesCredential(a?.credential, password)) throw new Error("E-mail ou senha inválidos.");
      localStorage.setItem(LOCAL_SESSION_KEY, email);
      return { user: { id: encodeEmail(email), email, user_metadata: { display_name: a.name, ...(a.preferences || {}) } }, session: { local: true } };
    },

    async logout() {
      if (hasSupabase) {
        const { error } = await client.auth.signOut();
        if (error) throw error;
      } else localStorage.removeItem(LOCAL_SESSION_KEY);
    },

    async resetPassword(email) {
      if (!hasSupabase) throw new Error("Recuperação por e-mail fica disponível quando o Supabase estiver configurado.");
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: location.href.split("#")[0] });
      if (error) throw error;
    },

    async updatePassword(password) {
      if (!hasSupabase) throw new Error("Atualização de senha exige Supabase.");
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
    },


    async updatePreferences(preferences) {
      if (hasSupabase) {
        const { data, error } = await client.auth.updateUser({ data: preferences });
        if (error) throw error;
        return data.user;
      }
      const email = localStorage.getItem(LOCAL_SESSION_KEY);
      if (!email) throw new Error("Sessão local não encontrada.");
      const accounts = await localAccounts();
      const account = accounts[email];
      if (!account) throw new Error("Conta local não encontrada.");
      account.preferences = { ...(account.preferences || {}), ...preferences };
      if (preferences.display_name) account.name = preferences.display_name;
      accounts[email] = account;
      saveLocalAccounts(accounts);
      return { id: encodeEmail(email), email, user_metadata: { display_name: account.name, ...(account.preferences || {}) } };
    },

    async getCurrentUser() {
      if (hasSupabase) {
        const { data: { session }, error } = await client.auth.getSession();
        if (error) throw error;
        return session?.user || null;
      }
      const accounts = await localAccounts();
      const email = localStorage.getItem(LOCAL_SESSION_KEY);
      if (!email) return null;
      const a = accounts[email];
      if (!validCredential(a?.credential)) return null;
      return { id: encodeEmail(email), email, user_metadata: { display_name: a.name, ...(a.preferences || {}) } };
    },

    async loadState(user) {
      if (!user) return blankState();
      if (!hasSupabase) {
        try {
          return { ...blankState(), ...JSON.parse(localStorage.getItem(dataKey(user.email)) || "{}") };
        } catch { return blankState(); }
      }
      const tables = [
        ["projects","projects"], ["finance_entries","finance"], ["accounts","accounts"],
        ["notes","notes"], ["note_folders","noteFolders"], ["pets","pets"], ["calendar_events","calendar"],
        ["vehicles","vehicles"], ["study_sessions","studySessions"], ["books","books"],
        ["habits","habits"], ["habit_logs","habitLogs"], ["notifications","notifications"], ["debts","debts"]
      ];
      const result = blankState();
      for (const [table,key] of tables) {
        const { data, error } = await client.from(table).select("*").order("created_at", { ascending: false });
        if (error) {
          const optional = ["habits","habit_logs","notifications","debts"].includes(table);
          if (optional && (error.code === "42P01" || String(error.message || "").toLowerCase().includes("does not exist"))) continue;
          throw error;
        }
        result[key] = (data || []).map(row => row.payload ? { ...row.payload, id: row.id } : row);
      }
      return result;
    },

    async saveState(user,state) {
      if (!user) return;
      if (!hasSupabase) {
        localStorage.setItem(dataKey(user.email), JSON.stringify(state));
      }
    },

    async upsertEntity(user, table, entity) {
      if (!hasSupabase) return entity;
      const row = item => ({ id: item.id, user_id: user.id, payload: item, updated_at: new Date().toISOString() });
      // Uma série inteira vai no mesmo pedido e na mesma transação do Postgres.
      const payload = Array.isArray(entity) ? entity.map(row) : row(entity);
      const { error } = await client.from(table).upsert(payload);
      if (error) throw error;
      return entity;
    },

    async writeFinancialRows(user, table, entries, previous) {
      try {
        if (entries.length) {
          await api.upsertEntity(user, table, entries.length === 1 ? entries[0] : entries);
        } else {
          const { data, error } = await client.from(table).delete().eq("id", previous.id).select("id");
          if (error) throw error;
          if (data?.length !== 1) throw new Error("Exclusão sem confirmação.");
        }
        return;
      } catch (error) {
        // Uma recusa explícita do banco não é uma perda da resposta de rede.
        const databaseError = /^(?:PGRST[A-Z0-9]+|[0-9A-Z]{5})$/.test(error?.code || "");
        if (databaseError || error?.status === 401) throw error;
        // Se o servidor já gravou, repetir o formulário criaria outros IDs.
        const ids = entries.length ? entries.map(row => row.id) : [previous.id];
        let rows;
        try {
          const { data, error: readError } = await client.from(table)
            .select("id,payload").eq("user_id", user.id).in("id", ids);
          if (!readError) rows = data;
        } catch { /* A conexão ainda pode estar fora do ar. */ }
        if (rows) {
          const matches = item => {
            const saved = rows.find(row => row.id === item.id)?.payload;
            return saved && Object.keys(saved).length === Object.keys(item).length
              && Object.keys(item).every(key => saved[key] === item[key]);
          };
          if (entries.length && entries.every(matches)) return;
          if (previous ? matches(previous) : !rows.length) throw error;
        }
        // Nenhuma certeza sobre o resultado. Não reenviar a operação às cegas.
        throw Object.assign(new Error("Gravação não confirmada."), { uncertain: true });
      }
    },

    async deleteEntity(user, table, id) {
      if (!hasSupabase) return;
      const { error } = await client.from(table).delete().eq("id", id);
      if (error) throw error;
    },

    async savePushSubscription(user, subscription) {
      if (!hasSupabase) throw new Error("Notificações push exigem Supabase.");
      const json = typeof subscription?.toJSON === "function" ? subscription.toJSON() : subscription;
      if (!json?.endpoint) throw new Error("Assinatura de notificações inválida.");
      const row = { user_id: user.id, endpoint: json.endpoint, subscription: json, enabled: true, updated_at: new Date().toISOString() };
      const { error } = await client.from("push_subscriptions").upsert(row, { onConflict: "endpoint" });
      if (error) throw error;
      return row;
    },

    async removePushSubscription(user, endpoint) {
      if (!hasSupabase || !endpoint) return;
      const { error } = await client.from("push_subscriptions").delete().eq("user_id", user.id).eq("endpoint", endpoint);
      if (error) throw error;
    },

    onAuthStateChange(callback) {
      if (!hasSupabase) return { data: { subscription: { unsubscribe(){} } } };
      return client.auth.onAuthStateChange((event, session) => callback(event, session?.user || null));
    }
  };

  window.FrontierBackend = api;
})();