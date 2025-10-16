'use strict';

module.exports = appInfo => {
  const config = {};

  // use for cookie sign key, should change to your own and keep security
  config.keys = appInfo.name + '_a123s45xyt';

  // add your config here
  config.site = ''
  config.name = ''
  config.key = ''

  config.view = {
    defaultViewEngine: 'ejs',
    defaultExtension: '.ejs',
  };

  config.sequelize = {
    dialect: '',
    host: '',
    port: '',
    database: '',
    username: '',
    password: '',
    define: {
      timestamps: false,
      createdAt: 'created',
      updatedAt: 'updated',
      underscored: true,
    },
  };

  config.security = {
    csrf: {
      enable: false,
      ignoreJSON: true,
    },
  };

  config.cors = {
    origin: '*',
    allowMethods: 'GET,HEAD,PUT,POST,DELETE,PATCH',
    allowedHeaders: 'Origin, x-requested-with, Content-Type, X-Token',
    credentials: true,
  };

  config.leancloud = {
    host: ''
  };

  config.wechat = {
    appid: '',
    secret: '',
    payKey: '', 
    mchId: '', 
    notifyUrl: '', 
    unifiedOrderApi: 'https://api.mch.weixin.qq.com/pay/unifiedorder',
    webAppKey: '', 
    webAppSecret: '',
  };

  config.qiniu = {
    ak: '',
    sk: '',
    publicBucket: '',
    publicDomain: '',
  };

  return config;
};
