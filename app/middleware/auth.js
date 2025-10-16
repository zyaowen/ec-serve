
module.exports = () => {
  return async function (ctx, next) {
    if(!ctx.session.uid){
        ctx.status = 401;
        ctx.body = { msg: '身份认证失效', status: 401 }
        return
      }
      await next();
    }
};
