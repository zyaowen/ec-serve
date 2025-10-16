'use strict';

const Controller = require('egg').Controller;

class OrderController extends Controller {

   // オーダー番号や支払い番号などを生成するツール
  randomStr() { return this.ctx.helper.randomStr() };

  async pay() {
    const uid = this.ctx.session.uid;
    // payment_typeはユーザー指定の支払い方法、WechatPayやAliPayなど
    const payment_type = this.ctx.request.body.payment_type ? this.ctx.request.body.payment_type : 'wechat';
    // portはどの端末からのユーザー、アプリやウェブなど
    const port =  this.ctx.request.body.port ? this.ctx.request.body.port : 'app';
    const order_id = this.ctx.request.body.order_id;
    // site_idに基づいて、決済プラットフォームの入金マーチャントを特定します
    const site_id = this.ctx.params.site ? this.ctx.params.site : this.config.site;
    let err, payment, order, site, prepay;

    // 有効マーチャントをチェックして、マーチャントデータをゲットします
    [err, site] = await this.ctx.service.site.site.findOne({ site_id }, true);
    if(!site) {
      if(err) console.error(err);
      return this.ctx.body = { msg: '获取站点失败' }
    }

    // 有効オーダーをチェックして、オーダーデータをゲットします
    [err, order] = await this.ctx.service.order.order.findOne({order_id}, true);
    if(!order || order.items.length < 1){
      console.error('订单查询失败');
      return this.ctx.body = { msg: '订单查询失败' }
    }
    // オーダーの支払い記録を生成します
    [err, payment] = await this.ctx.service.order.payment.create({
      payment_no: this.randomStr(),
      payment_type,
      order_id: order.order_id,
      amount: order.pay_amount
    });

    if(!payment.amount){
      // クーポンやポイントを使って支払い金額はゼロの場合、直接にオーダーを更新業務に進みます
      const return_code = await this.ctx.service.order.order.paySuccess(payment, 'system', '', site);
      if(return_code != 'SUCCESS') return this.ctx.body = { msg: '订单支付失败，请联系客服处理' };
    }else{
      if(payment_type === 'wechat'){
        // 当該マーチャントが現端末での決済に対応しているか確認します
        if((!site.variable.wechat_app_id && port == 'app') || (!site.variable.wechat_web_app_id && port == 'web')){
          console.error('站点未开通微信支付');
          return this.ctx.body = { msg: '站点未开通微信支付' }
        }
        // WeChatPay API インターフェースへのパラメーターを構築します
        // bodyはWeChatPayの支払い画面に表示されている商品名
        let body = site.variable.wechat_pay_body ? site.variable.wechat_pay_body : '电商平台';
        if(order.items[0].goods){
          body = order.items.length > 1 ? order.items[0].goods.goods_name + '...等' : order.items[0].goods.goods_name;
        }
        let payParams = {
            appid: site.variable.wechat_app_id,
            mch_id: site.variable.wechat_mch_id,
            body,
            out_trade_no: payment.payment_no,
            total_fee: payment.amount,
            spbill_create_ip: this.ctx.ip,
            notify_url: site.variable.wechat_notify_url,
            trade_type: 'MWEB'
          };
        if(port == 'web'){
          payParams.appid = site.variable.wechat_web_app_id;
        }
         // WeChatPay API インターフェースをコールします
        [err, prepay] = await this.ctx.service.pay.wechat.unifiedorder(payParams, site.variable.wechat_pay_key);

        if (!prepay || prepay.result_code == 'FAIL') {
          const return_msg = prepay ? prepay.err_code_des : prepay;
          console.error(`微信支付失败：${return_msg}`);
          return this.ctx.body = { msg: `微信支付失败：${return_msg}` };
        }
        // フロントエンドではWeChatのJS APIをコールするパラメーターを構築します
        prepay = this.ctx.service.pay.wechat.getAppPayment(prepay, payParams.appid, site.variable.wechat_pay_key);

      }else if(payment_type === 'alipay'){
        let data = {
          subject: site.variable.alipay_body ? site.variable.alipay_body : '电商平台',
          out_trade_no: payment.payment_no,
          total_amount: order.pay_amount/100,
        };
        let basicParams = {
          return_url: site.variable.alipay_return_url + order.order_id,
          notify_url: site.variable.alipay_notify_url
        };
        let payResult = await this.ctx.service.pay.alipay.unifiedorder(site.variable, data, basicParams);

        if (payResult.code == 0 && payResult.message == 'success'){
          prepay = payResult.data;
        } else {
          console.error('支付宝支付下单失败，请稍后再试。');
          return this.ctx.body = { msg: '支付宝支付下单失败，请稍后再试。' }
        }
      }
    }
    let body = { ret: true, prepay };
    return this.ctx.body = body;
  }

  async wechatPayNotify() {
    const site_id = this.ctx.params.site ? this.ctx.params.site : this.config.site;
    let err, payment, site;
    let return_code = 'FAIL';
    const notify = await this.ctx.service.pay.wechat.payNotifyCallBack();
    if(notify){
      // マーチャントデータをゲットします
      [err, site] = await this.ctx.service.site.site.findOne({ site_id }, true);
      if(site) {
        if(site.variable.wechat_pay_key){
          // サインをチュックします
          const notifySign = notify.sign;
          delete notify['sign'];
          const selfSign = this.ctx.service.pay.wechat.getSign(notify, site.variable.wechat_pay_key);
          if(notifySign === selfSign){
            // オーダーの決済記録をクエリして，金額を確認します
            [err, payment] = await this.ctx.service.order.payment.findOne({payment_no: notify.out_trade_no}, true);
            let total_fee = parseInt(notify.total_fee)
            if(payment && total_fee == payment.amount){
              // 決済完了、オーダーの状態更新など一連業務をトランザクションで処理します
              return_code = await this.ctx.service.order.order.paySuccess(payment, 'wechat', notify.transaction_id, site);
            }else{
              console.log('微信支付通知，查询支付单失败或金额不匹配：', notify.out_trade_no, payment);
            }
          }else{
            console.log('微信支付通知验签失败', notify)
          }
        }else{
          console.log('微信支付通知，站点未开通微信支付', site);
        }
      }else{
        console.log('微信支付通知，获取站点失败：', site_id ,err);
      }
    }

    this.ctx.body = return_code;
  }
}
module.exports = OrderController;
