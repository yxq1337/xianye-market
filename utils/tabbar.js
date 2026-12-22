/**
 * Each tab page owns a separate custom-tab-bar component instance. Pages must
 * sync their own instance in onShow with the tab key ('home' | 'shop' |
 * 'cart' | 'profile'); a global setData would only touch one instance.
 */
function syncTabBar(page, selectedKey) {
  if (!page || typeof page.getTabBar !== 'function') {
    return;
  }
  const tabBar = page.getTabBar();
  if (tabBar && typeof tabBar.refresh === 'function') {
    tabBar.refresh(selectedKey);
  }
}

module.exports = { syncTabBar };
