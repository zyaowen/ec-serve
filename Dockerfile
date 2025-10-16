# egg App
#
FROM node:latest
RUN ln -sf /usr/share/zoneinfo/Asia/Shanghai /etc/localtime && echo "Asia/Shanghai" > /etc/timezone
RUN mkdir -p /home/serve
WORKDIR /home/serve

COPY ./ /home/serve
RUN npm install

EXPOSE 7001

CMD ["npm", "run", "docker"]
