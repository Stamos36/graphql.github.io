const Router = {
  routes: {},

  addRoute(path, renderFn) {
    this.routes[path] = renderFn;
  },

  navigate(path) {
    window.location.hash = path;
  },

  getHash() {
    return window.location.hash.slice(1) || '/login';
  },

  handleRoute() {
    const path = this.getHash();

    if (path === '/profile' && !Auth.isAuthenticated()) {
      this.navigate('/login');
      return;
    }

    const renderFn = this.routes[path];
    if (renderFn) {
      renderFn();
    } else {
      this.navigate('/login');
    }
  },

  init() {
    window.addEventListener('hashchange', () => this.handleRoute());
    this.handleRoute();
  },
};
