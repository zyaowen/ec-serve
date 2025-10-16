'use strict';
const Service = require('egg').Service;
const queryString = require('querystring');
const crypto = require('crypto');
const convert = require('xml-js');
const axios = require('axios');

class WechatService extends Service {
  to() { return this.ctx.helper.to(...arguments) }

  // 乱数生成
  randomString(len) {
    len = len || 32;
    const $chars = 'ABCDEFGHJKMNPQRSTWXYZabcdefhijkmnprstwxyz2345678';
    const maxPos = $chars.length;
    let pwd = '';
    for (let i = 0; i < len; i++) {
      pwd += $chars.charAt(Math.floor(Math.random() * maxPos));
    }
    return pwd;
  }

　// サイン生成
  getSign(order, payKey) {
    // パラメーターは名称のASCIIコードで昇順します
    const sortedOrder = Object.keys(order).sort().reduce((accumulator, key) => {
      accumulator[key] = order[key];
      return accumulator;
    }, {})
    // URLのキーバリュー形式で文字列を構築します
    let stringOrder = queryString.stringify(sortedOrder, null, null, {
      encodeURIComponent: queryString.unescape
    })
    stringOrder = `${ stringOrder }&key=${ payKey }`;
    // MD5 ハッシュ演算をして大文字に変換します
    const sign = crypto.createHash('md5').update(stringOrder).digest('hex').toUpperCase();
    return sign;
  }

  async unifiedorder(payParams, payKey) {
    try {
      payParams.nonce_str = this.randomString();
      const sign = this.getSign(payParams, payKey);
      payParams = {
        xml: {
          ...payParams,
          sign
        }
      }
      const xmlOrder = convert.js2xml(payParams, {
        compact: true
      })
      const unifiedOrderApi = 'https://api.mch.weixin.qq.com/pay/unifiedorder';
      const wxPayResponse = await axios.post(unifiedOrderApi, xmlOrder);
      const _prepay = convert.xml2js(wxPayResponse.data, {
        compact: true,
        cdataKey: 'value',
        textKey: 'value'
      }).xml;
      const prepay = Object.keys(_prepay).reduce((accumulator, key) => {
        accumulator[key] = _prepay[key].value;
        return accumulator;
      }, {});
      return [null, prepay];
    } catch (error) {
      this.logger.error(error);
      return [error]
    }
  }

  getAppPayment(prepay, appId, payKey) {
    let wxJSApiParams = {
      appId,
      timeStamp: new Date().getTime() + '',
      nonceStr: this.randomString(),
      package: `prepay_id=${ prepay.prepay_id }`,
      signType: 'MD5'
    }; 
    const paySign = this.getSign(wxJSApiParams, payKey)
    if (prepay.trade_type == 'NATIVE' && prepay.code_url) {
      wxJSApiParams.code_url = prepay.code_url;
    };
    const redirect_url = encodeURIComponent(`https://${this.ctx.request.host}/single?refresh=1`);
    wxJSApiParams.mweb_url = `${prepay.mweb_url}&redirect_url=${redirect_url}`;
    return {
      ...wxJSApiParams,
      paySign
    }
  }

  async payNotifyCallBack() {
    return new Promise((resolve, reject) => {
      let data = '';
      this.ctx.req.setEncoding('utf8');
      try {
        this.ctx.req.on('data', function (chunk) {
          data += chunk;
        });
        this.ctx.req.on('end', function () {
          const _payment = convert.xml2js(data, {
            compact: true,
            cdataKey: 'value',
            textKey: 'value'
          }).xml;
          const payment = Object.keys(_payment).reduce((accumulator, key) => {
            accumulator[key] = _payment[key].value;
            return accumulator;
          }, {});
          resolve(payment)
        });
      } catch (error) {
        this.logger.error(error);
        reject(error)
      }
    })
  }
}
module.exports = WechatService;
