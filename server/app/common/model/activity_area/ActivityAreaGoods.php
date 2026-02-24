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
namespace app\common\model\activity_area;

use app\common\basics\Models;

class ActivityAreaGoods extends Models{

    //审核状态
    const AUDIT_STATUS_WAIT = 0;
    const AUDIT_STATUS_PASS = 1;
    const AUDIT_STATUS_REFUSE = 2;

    /**
     * @notes 获取活动专区商品的审核状态
     * @param bool $from
     * @return string|string[]
     * @author suny
     * @date 2021/7/13 6:37 下午
     */
    public static function getAuditStatus($from = true){
        $desc = [
            self::AUDIT_STATUS_WAIT     => '待审核',
            self::AUDIT_STATUS_PASS     => '审核通过',
            self::AUDIT_STATUS_REFUSE   => '审核拒绝',
        ];
        if(true === $from){
            return $desc;
        }
        return $desc[$from] ?? '';
    }

    /**
     * @notes 审核状态
     * @param $value
     * @param $data
     * @return string|string[]
     * @author suny
     * @date 2021/7/13 6:37 下午
     */
    public static function getAuditStatusAttr($value, $data){
        return self::getAuditStatus($data['audit_status']);
    }

}