const GraphQL = {
  async query(query, variables = {}) {
    const token = Auth.getToken();
    if (!token) throw new Error('Not authenticated');

    const res = await fetch(`${DOMAIN}/api/graphql-engine/v1/graphql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ query, variables }),
    });

    const json = await res.json();
    if (json.errors) throw new Error(json.errors[0].message);
    console.log('[GraphQL]', query.trim().slice(0, 80) + '...', json.data);
    return json.data;
  },

  async getUser() {
    // Try with level first, fall back to basic fields
    const fallback = async () => {
      const data = await this.query(`
        {
          user {
            id
            login
            attrs
          }
        }
      `);
      return data.user[0];
    };

    try {
      const data = await this.query(`
        {
          user {
            id
            login
            attrs
            level
          }
        }
      `);
      return data.user[0];
    } catch {
      return fallback();
    }
  },

  async getXPTransactions() {
    const data = await this.query(`
      {
        transaction(
          where: { type: { _eq: "xp" } }
          order_by: { createdAt: asc }
        ) {
          id
          amount
          objectId
          createdAt
          path
        }
      }
    `);
    return data.transaction;
  },

  async getAuditTransactions() {
    const data = await this.query(`
      {
        transaction(
          where: { type: { _in: ["up", "down"] } }
        ) {
          id
          amount
          type
          objectId
          path
        }
      }
    `);
    return data.transaction;
  },

  async getProgress() {
    const data = await this.query(`
      {
        progress {
          id
          grade
          objectId
          path
          createdAt
        }
      }
    `);
    return data.progress;
  },

  async getResults() {
    const data = await this.query(`
      {
        result {
          id
          grade
          type
          objectId
          path
          createdAt
        }
      }
    `);
    return data.result;
  },

  async getObjects() {
    const data = await this.query(`
      {
        object {
          id
          name
          type
        }
      }
    `);
    return data.object;
  },

  async getObjectById(id) {
    const data = await this.query(`
      {
        object(where: { id: { _eq: ${id} } }) {
          id
          name
          type
        }
      }
    `);
    return data.object[0];
  },

  async getAllData() {
    const [user, xpTransactions, auditTransactions, progress, results, objects] =
      await Promise.all([
        this.getUser(),
        this.getXPTransactions(),
        this.getAuditTransactions(),
        this.getProgress(),
        this.getResults(),
        this.getObjects(),
      ]);
    return { user, xpTransactions, auditTransactions, progress, results, objects };
  },
};
