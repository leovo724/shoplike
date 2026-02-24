(global["webpackJsonp"]=global["webpackJsonp"]||[]).push([["components/shop-title/shop-title"],{"210e":function(t,n,e){"use strict";var o=e("ffc5"),i=e.n(o);i.a},"7a24":function(t,n,e){"use strict";e.r(n);var o=e("ebb5"),i=e("e741");for(var u in i)["default"].indexOf(u)<0&&function(t){e.d(n,t,(function(){return i[t]}))}(u);e("210e");var r=e("828b"),c=Object(r["a"])(i["default"],o["b"],o["c"],!1,null,"63c02cb4",null,!1,o["a"],void 0);n["default"]=c.exports},e741:function(t,n,e){"use strict";e.r(n);var o=e("f161"),i=e.n(o);for(var u in o)["default"].indexOf(u)<0&&function(t){e.d(n,t,(function(){return o[t]}))}(u);n["default"]=i.a},ebb5:function(t,n,e){"use strict";e.d(n,"b",(function(){return i})),e.d(n,"c",(function(){return u})),e.d(n,"a",(function(){return o}));var o={uIcon:function(){return e.e("components/uview-ui/components/u-icon/u-icon").then(e.bind(null,"0e34"))}},i=function(){var t=this.$createElement;this._self._c},u=[]},f161:function(t,n,e){"use strict";Object.defineProperty(n,"__esModule",{value:!0}),n.default=void 0;var o={name:"shop-title",options:{virtualHost:!0},props:{name:{type:String},shop:{type:Object},isLink:{type:Boolean,default:!0}},data:function(){return{}},methods:{toShop:function(){var t=this.isLink,n=this.shop;t&&this.$Router.push({path:"/pages/store_index/store_index",query:{id:n.shop_id||n.id}})}}};n.default=o},ffc5:function(t,n,e){}}]);
;(global["webpackJsonp"] = global["webpackJsonp"] || []).push([
    'components/shop-title/shop-title-create-component',
    {
        'components/shop-title/shop-title-create-component':(function(module, exports, __webpack_require__){
            __webpack_require__('df3c')['createComponent'](__webpack_require__("7a24"))
        })
    },
    [['components/shop-title/shop-title-create-component']]
]);
