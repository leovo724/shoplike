(global["webpackJsonp"]=global["webpackJsonp"]||[]).push([["components/order-dialog/order-dialog"],{"22c8":function(e,n,t){"use strict";t.r(n);var r=t("c9b1"),u=t("f450");for(var o in u)["default"].indexOf(o)<0&&function(e){t.d(n,e,(function(){return u[e]}))}(o);var c=t("828b"),i=Object(c["a"])(u["default"],r["b"],r["c"],!1,null,null,null,!1,r["a"],void 0);n["default"]=i.exports},c9b1:function(e,n,t){"use strict";t.d(n,"b",(function(){return u})),t.d(n,"c",(function(){return o})),t.d(n,"a",(function(){return r}));var r={uModal:function(){return t.e("components/uview-ui/components/u-modal/u-modal").then(t.bind(null,"01c9"))}},u=function(){var e=this.$createElement;this._self._c},o=[]},ec46:function(e,n,t){"use strict";var r=t("47a9");Object.defineProperty(n,"__esModule",{value:!0}),n.default=void 0;var u=r(t("7eb4")),o=r(t("ee10")),c={props:{type:Number,orderId:[Number,String]},data:function(){return{show:!1}},methods:{open:function(){this.show=!0},close:function(){this.show=!1},onConfirm:function(){var e=this;return(0,o.default)(u.default.mark((function n(){return u.default.wrap((function(n){while(1)switch(n.prev=n.next){case 0:e.type,e.orderId,null,e.$emit("confirm");case 3:case"end":return n.stop()}}),n)})))()}},computed:{getTipsText:function(){var e=this.type;switch(e){case 0:return"确认取消订单吗？";case 1:return"确认删除订单吗?";case 2:return"确认收货吗?"}}}};n.default=c},f450:function(e,n,t){"use strict";t.r(n);var r=t("ec46"),u=t.n(r);for(var o in r)["default"].indexOf(o)<0&&function(e){t.d(n,e,(function(){return r[e]}))}(o);n["default"]=u.a}}]);
;(global["webpackJsonp"] = global["webpackJsonp"] || []).push([
    'components/order-dialog/order-dialog-create-component',
    {
        'components/order-dialog/order-dialog-create-component':(function(module, exports, __webpack_require__){
            __webpack_require__('df3c')['createComponent'](__webpack_require__("22c8"))
        })
    },
    [['components/order-dialog/order-dialog-create-component']]
]);
