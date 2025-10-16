# README
開発したEコマースシステムにおける、Egg.js（Node.jsフレームワーク）を用いたWeChatPayの連携コード。

１. 決済を開始するために、サインを生成してWeChat Payのサーバーに注文情報を登録する統一下単インターフェースの呼び出し（controller.order.order.pay）

２.　決済が成功した際、通知コールバックの受信（controller.order.order.wechatPayNotify）
