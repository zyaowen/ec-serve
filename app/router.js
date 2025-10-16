'use strict';

/**
 * @param {Egg.Application} app - egg application
 */
module.exports = app => {
  const login_auth = app.middleware.auth();
  const { router, controller } = app;

  // オーダー決済
  router.post('/:site/order/pay', login_auth, controller.order.order.pay);
  // WeChatPay決済結果通知
  router.post('/:site/order/wechatPayNotify', controller.order.order.wechatPayNotify);

};
