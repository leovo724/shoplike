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

namespace app\common\model\printer;


use app\common\basics\Models;

/**
 * 打印机配置模型
 * Class PrinterConfig
 * @package app\common\model
 */
class PrinterConfig extends Models
{

    /**
     * @notes 根据打印机类型(易联云=1)获取配置
     * @param $type
     * @param $shop_id
     * @return array
     * @author 段誉
     * @date 2022/1/19 19:01
     */
    public static function getConfigByType($type, $shop_id)
    {
        return PrinterConfig::where(['type' => $type, 'shop_id' => $shop_id])
            ->field('client_id,client_secret')
            ->findOrEmpty()->toArray();
    }


    /**
     * @notes 根据id获取配置
     * @param $id
     * @param $shop_id
     * @return array
     * @author 段誉
     * @date 2022/1/20 9:56
     */
    public static function getConfigById($id, $shop_id)
    {
        return PrinterConfig::where(['id' => $id, 'shop_id' => $shop_id])
            ->field('client_id,client_secret')
            ->findOrEmpty()->toArray();
    }


}