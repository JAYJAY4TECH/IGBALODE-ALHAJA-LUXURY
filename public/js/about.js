(async function () {
      await window.CONFIG.load();
      UI.renderNavbar("About Us");
      UI.renderFooter();
      UI.observeReveals();
    })();
