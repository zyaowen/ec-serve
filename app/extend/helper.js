const md5 = require('md5');
const moment = require('moment');
module.exports = {
  getNowTime() {
    return new Date().getTime();
  },
  to(promise){
    return promise.then(function(){
        return [null, ...arguments];
    }).catch(err => {
        return [err];
    });
  },
  randomStr(num = 6) {
    let no = "";
    for (let i = 0; i < num; i++) {
      no += Math.floor(Math.random() * 10);
    }
    return ('' + new Date().getTime()).substr(2, 10) + no;
  },
  getToken(str) {
    return md5(str + this.config.key);
  },
  formatDate (time, format) {
    return moment(parseInt(time)).format(format);
  }
};
