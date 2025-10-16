'use strict';
const Service = require('egg').Service;
const Alipay = require('../../alipay/lib/index');

class AlipayService extends Service {

  async unifiedorder(variable, data, basicParams) {
    const alipayInitConfig = {
      app_id: variable.alipay_app_id,
      appPrivKeyFile: variable.alipay_app_privkey,
      alipayPubKeyFile: variable.alipay_pubkey,
    };
    const alipayService = new Alipay(alipayInitConfig);
    const deviceAgent = this.ctx.request.headers['user-agent'].toLowerCase();
    const flag = deviceAgent.match(/(iphone|ipod|ipad|android)/);
    if (flag) {
      return alipayService.createWebOrderURL(data, basicParams);
    }
    return alipayService.createPageOrderURL(data, basicParams);
  }
  async noticeResult(noticeParams, variable) {
    const alipayInitConfig = {
      app_id: variable.alipay_app_id,
      appPrivKeyFile: variable.alipay_app_privkey,
      alipayPubKeyFile: variable.alipay_pubkey,
    };
    const alipayService = new Alipay(alipayInitConfig);
    return alipayService.makeNotifyResponse(noticeParams);
  }
}
module.exports = AlipayService;
