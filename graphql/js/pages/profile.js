Router.addRoute('/profile', function renderProfile() {
  const Profile = {
    data: null,
    passFailData: null,

    async start() {
      this.buildLayout();
      Chart.init();
      this.setupLogout();
      await this.loadProfile();
    },

    buildLayout() {
      document.getElementById('app').innerHTML = `
        <header class="profile-header">
          <div class="header-left">
            <h2>Zone01</h2>
            <span class="header-separator">|</span>
            <span id="user-login-display" class="user-login"></span>
          </div>
          <div class="header-right">
            <span id="user-xp-header" class="xp-badge"></span>
            <button id="logout-btn" class="btn-logout">Logout</button>
          </div>
        </header>

        <main class="profile-content">
          <div class="cards-grid">
            <div class="card">
              <div class="card-header"><h3>User Info</h3></div>
              <div class="card-body">
                <div class="info-row"><span class="info-label">Login</span><span class="info-value" id="info-login">\u2014</span></div>
                <div class="info-row"><span class="info-label">ID</span><span class="info-value" id="info-id">\u2014</span></div>
                <div class="info-row"><span class="info-label">Email</span><span class="info-value" id="info-email">\u2014</span></div>
                <div class="info-row"><span class="info-label">Level</span><span class="info-value" id="info-level">\u2014</span></div>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><h3>Audit Ratio</h3></div>
              <div class="card-body card-center">
                <span class="audit-value" id="audit-ratio">\u2014</span>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><h3>Total XP</h3></div>
              <div class="card-body card-center">
                <span class="xp-value" id="xp-total">0</span>
                <span class="xp-label">B</span>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><h3>Pass / Fail</h3></div>
              <div class="card-body card-center">
                <span class="audit-value" id="passfail-ratio">\u2014</span>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><h3>Projects Done</h3></div>
              <div class="card-body card-center">
                <span class="xp-value" id="projects-count">\u2014</span>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><h3>Audits</h3></div>
              <div class="card-body">
                <div class="info-row"><span class="info-label">Done</span><span class="info-value" id="audits-done">\u2014</span></div>
                <div class="info-row"><span class="info-label">Received</span><span class="info-value" id="audits-received">\u2014</span></div>
              </div>
            </div>

            <div class="card">
              <div class="card-header"><h3>Top Skills</h3></div>
              <div class="card-body"><div class="skills-list" id="skills-list"></div></div>
            </div>
          </div>

          <div class="charts-section">
            <h3>Statistics</h3>
            <div class="charts-grid">
              <div class="chart-card">
                <h4>XP Over Time</h4>
                <div class="chart-container" id="chart-line-container">
                  <svg id="chart-line" viewBox="0 0 800 400"></svg>
                </div>
              </div>
              <div class="chart-card">
                <h4>XP by Project</h4>
                <div class="chart-container" id="chart-bar-container">
                  <svg id="chart-bar" viewBox="0 0 800 400"></svg>
                </div>
              </div>
              <div class="chart-card">
                <h4>Pass / Fail Ratio</h4>
                <div class="chart-container" id="chart-donut-container">
                  <svg id="chart-donut" viewBox="0 0 400 400"></svg>
                </div>
              </div>
              <div class="chart-card">
                <h4>XP per Month</h4>
                <div class="chart-container" id="chart-monthly-container">
                  <svg id="chart-monthly" viewBox="0 0 800 400"></svg>
                </div>
              </div>
            </div>
          </div>
        </main>

        <div id="loading-overlay" class="loading-overlay">
          <div class="spinner"></div>
          <p>Loading your data...</p>
        </div>
      `;
    },

    setupLogout() {
      document.getElementById('logout-btn').addEventListener('click', (e) => {
        e.preventDefault();
        Auth.logout();
      });
    },

    showLoading(show) {
      const el = document.getElementById('loading-overlay');
      if (el) el.classList.toggle('hidden', !show);
    },

    async loadProfile() {
      this.showLoading(true);

      try {
        this.data = await GraphQL.getAllData();
        console.log('[Profile Data]', this.data);
        this.data.filteredXp = this.data.xpTransactions.filter(t => {
          const p = t.path.toLowerCase();
          return !p.includes('piscine-go/') && !p.includes('piscine-js/') && !p.includes('ai-starter/');
        });
        this.renderProfile();
        this.renderCharts();
      } catch (err) {
        console.error('Failed to load profile:', err);
        if (err.message && (err.message.includes('Authentication') || err.message.includes('JWT'))) {
          Auth.logout();
        }
      } finally {
        this.showLoading(false);
      }
    },

    renderProfile() {
      const { user, auditTransactions, progress } = this.data;

      document.getElementById('user-login-display').textContent = user.login;
      document.getElementById('info-login').textContent = user.login;
      document.getElementById('info-id').textContent = user.id;

      let email = '\u2014';
      if (user.attrs) {
        try {
          const attrs = typeof user.attrs === 'string' ? JSON.parse(user.attrs) : user.attrs;
          console.log('[attrs]', attrs);
          email = attrs.email || attrs.emailAddress || '\u2014';
        } catch { /* ignore */ }
      }
      document.getElementById('info-email').textContent = email;

      const level = progress.reduce((sum, p) => {
        const path = (p.path || '').toLowerCase();
        const excluded = path.includes('piscine-go/') || path.includes('piscine-js/') || path.includes('ai-starter/') || path.includes('checkpoint/');
        if (!excluded && path.includes('div-01')) {
          if (path.includes('checkpoint') && p.grade < 1){
            return sum + 0.5;
          } else if (p.grade != null && p.grade !== 0) {
            return sum + 1;
          }
        }
        return Math.floor(sum);
      }, 0);
      console.log('[level] computed level:', level);
      document.getElementById('info-level').textContent = level || '\u2014';

      const totalXp = this.data.filteredXp.reduce((sum, t) => sum + t.amount, 0);
      const pathTypes = [...new Set(this.data.filteredXp.map(t => t.path.split('/')[2] || 'root'))];
      console.log('[XP sum]', totalXp, 'count:', this.data.filteredXp.length, 'path types:', pathTypes);
      const xpFormatted = totalXp >= 1000 ? (totalXp / 1000).toFixed(1) : totalXp.toString();
      const xpUnit = totalXp >= 1000000 ? 'MB' : totalXp >= 1000 ? 'kB' : 'B';
      document.getElementById('xp-total').textContent = xpFormatted;
      document.querySelector('#xp-total').nextElementSibling.textContent = xpUnit;
      document.getElementById('user-xp-header').textContent = `${xpFormatted} ${xpUnit} XP`;

      const up = auditTransactions.filter(t => t.type === 'up').reduce((s, t) => s + t.amount, 0);
      const down = auditTransactions.filter(t => t.type === 'down').reduce((s, t) => s + t.amount, 0);
      const ratio = down > 0 ? (up / down).toFixed(2) : up > 0 ? '\u221e' : '\u2014';
      document.getElementById('audit-ratio').textContent = ratio;

      const graded = progress.filter(p => p.grade != null);
      const passed = graded.filter(p => p.grade >= 1).length;
      const failed = graded.filter(p => p.grade < 1).length;
      const totalGraded = passed + failed;
      const passPct = totalGraded > 0 ? Math.round(passed / totalGraded * 100) : 0;
      document.getElementById('passfail-ratio').textContent = totalGraded > 0 ? `${passPct}%` : '\u2014';
      this.passFailData = { passed, failed, total: totalGraded };

      const donePaths = new Set();
      progress.forEach(p => {
        if (p.grade >= 1) {
          const project = p.path.split('/').pop();
          if (project) donePaths.add(project);
        }
      });
      document.getElementById('projects-count').textContent = donePaths.size;

      document.getElementById('audits-done').textContent = auditTransactions.filter(t => t.type === 'up').length;
      document.getElementById('audits-received').textContent = auditTransactions.filter(t => t.type === 'down').length;

      this.renderSkills(user.attrs);
    },

    renderSkills(attrs) {
      const container = document.getElementById('skills-list');
      container.innerHTML = '';

      let skills = [];
      try {
        const parsed = typeof attrs === 'string' ? JSON.parse(attrs) : (attrs || {});
        if (parsed.skills && typeof parsed.skills === 'object') {
          skills = Object.entries(parsed.skills)
            .map(([n, a]) => ({ name: n, amount: Number(a) }))
            .filter(s => s.amount > 0)
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 6);
        }
      } catch { /* ignore */ }

      if (!skills.length) {
        container.innerHTML = '<p style="color:var(--text-secondary);font-size:.85rem">No skill data available.</p>';
        return;
      }

      const maxAmt = Math.max(...skills.map(s => s.amount));
      skills.forEach(s => {
        const pct = (s.amount / maxAmt) * 100;
        const row = document.createElement('div');
        row.className = 'skill-row';
        row.innerHTML = [
          `<span class="skill-name">${this.capitalize(s.name)}</span>`,
          '<div class="skill-bar"><div class="skill-fill" style="width:' + pct + '%"></div></div>',
          `<span class="skill-amount">${s.amount}</span>`,
        ].join('');
        container.appendChild(row);
      });
    },

    renderCharts() {
      const { xpTransactions } = this.data;

      if (xpTransactions.length >= 2) {
        Chart.drawLineChart('chart-line', xpTransactions);
      } else {
        document.getElementById('chart-line-container').innerHTML =
          '<p style="color:var(--text-secondary);text-align:center;padding:2rem">Not enough XP data for a chart.</p>';
      }

      if (xpTransactions.length >= 1) {
        Chart.drawBarChart('chart-bar', xpTransactions);
      } else {
        document.getElementById('chart-bar-container').innerHTML =
          '<p style="color:var(--text-secondary);text-align:center;padding:2rem">Not enough data.</p>';
      }

      const { passed, failed, total } = this.passFailData || { passed: 0, failed: 0, total: 0 };
      if (total > 0) {
        Chart.drawDonutChart('chart-donut', [
          { label: 'Passed', value: passed, color: '#00d4aa' },
          { label: 'Failed', value: failed, color: '#ff4466' },
        ]);
      } else {
        document.getElementById('chart-donut-container').innerHTML =
          '<p style="color:var(--text-secondary);text-align:center;padding:2rem">No graded progress data.</p>';
      }

      if (xpTransactions.length >= 1) {
        Chart.drawMonthlyBarChart('chart-monthly', xpTransactions);
      } else {
        document.getElementById('chart-monthly-container').innerHTML =
          '<p style="color:var(--text-secondary);text-align:center;padding:2rem">Not enough data.</p>';
      }
    },

    capitalize(str) {
      return str.charAt(0).toUpperCase() + str.slice(1).replace(/_/g, ' ');
    },
  };

  Profile.start();
});
