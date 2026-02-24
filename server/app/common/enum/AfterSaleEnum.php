<?php
// +----------------------------------------------------------------------
// | likeshop开源商城系统
// +----------------------------------------------------------------------
// | 欢迎阅读学习系统程序代码，建议反馈是我们前进的动力
// | gitee下载：https://gitee.com/likeshop_gitee
// | github下载：https://github.com/likeshop-github
// | 访问官网：https://www.likeshop.cn
// | 访问社区：https://home.likeshop.cn
// | 访问手册：http://doc.likeshop.cn
// | 微信公众号：likeshop技术社区
// | likeshop系列产品在gitee、github等公开渠道开源版本可免费商用，未经许可不能去除前后端官方版权标识
// |  likeshop系列产品收费版本务必购买商业授权，购买去版权授权后，方可去除前后端官方版权标识
// | 禁止对系统程序代码以任何目的，任何形式的再发布
// | likeshop团队版权所有并拥有最终解释权
// +----------------------------------------------------------------------
// | author: likeshop.cn.team
// +----------------------------------------------------------------------


namespace app\common\enum;

/**
 * 售后退款相关 枚举类型
 * Class AfterSaleEnum
 * @Author ISH
 * @package app\common\enum
 */
class AfterSaleEnum
{
    //售后状态status
    const STATUS_ING = 0;//-申请退款
    const STATUS_MECHANT_REFUSED = 1;//商家拒绝
    const STATUS_GOODS_RETURNED = 2;//商品待退货
    const STATUS_RECEIVE_GOODS = 3;//商家待收货
    const STATUS_MECHANT_REFUSED_GOODS = 4;//商家拒收货
    const STATUS_WAITING = 5;//等待退款
    const STATUS_COMPLETE = 6;//退款成功
   
}