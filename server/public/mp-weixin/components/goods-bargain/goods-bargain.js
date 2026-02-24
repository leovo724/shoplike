(global["webpackJsonp"]=global["webpackJsonp"]||[]).push([["components/goods-bargain/goods-bargain"],{"009e":function(n,t,e){"use strict";var o=e("974f"),i=e.n(o);i.a},"3d08":function(n,t,e){"use strict";e.r(t);var o=e("e9e9"),i=e("9c70");for(var s in i)["default"].indexOf(s)<0&&function(n){e.d(t,n,(function(){return i[n]}))}(s);e("009e");var a=e("828b"),u=Object(a["a"])(i["default"],o["b"],o["c"],!1,null,null,null,!1,o["a"],void 0);t["default"]=u.exports},"974f":function(n,t,e){},"9c70":function(n,t,e){"use strict";e.r(t);var o=e("e329"),i=e.n(o);for(var s in o)["default"].indexOf(s)<0&&function(n){e.d(t,n,(function(){return o[n]}))}(s);t["default"]=i.a},e329:function(n,t,e){"use strict";Object.defineProperty(t,"__esModule",{value:!0}),t.default=void 0;var o=e("9e02"),i=e("6df1"),s=(e("52fa"),{data:function(){return{page:1,loadingStatus:i.loadingType.LOADING,lists:[]}},mounted:function(){this.$getBargainList(),console.log(this.lists)},methods:{$getBargainList:function(){var n=this;console.log("下拉"),(0,o.getBargainList)({page_size:10,page_no:1}).then((function(t){console.log(t),n.lists=t.data.list,console.log(n.lists)}))}}});t.default=s},e9e9:function(n,t,e){"use strict";e.d(t,"b",(function(){return i})),e.d(t,"c",(function(){return s})),e.d(t,"a",(function(){return o}));var o={goodsList:function(){return e.e("components/goods-list/goods-list").then(e.bind(null,"2766"))}},i=function(){var n=this.$createElement;this._self._c},s=[]}}]);
;(global["webpackJsonp"] = global["webpackJsonp"] || []).push([
    'components/goods-bargain/goods-bargain-create-component',
    {
        'components/goods-bargain/goods-bargain-create-component':(function(module, exports, __webpack_require__){
            __webpack_require__('df3c')['createComponent'](__webpack_require__("3d08"))
        })
    },
    [['components/goods-bargain/goods-bargain-create-component']]
]);
