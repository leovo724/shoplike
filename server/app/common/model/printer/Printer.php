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
 * 打印机模型
 * Class Printer
 * @package app\common\model
 */
class Printer extends Models
{

    // 设备类型描述
    public function getTypeDescAttr($value, $data)
    {
        return PrinterConfig::where(['id' => $data['config_id']])->value('name');
    }

    // 状态描述
    public function getStatusDescAttr($value, $data)
    {
        return $data['status'] ? '开启' : '关闭';
    }

    // 自动打印描述
    public function getAutoPrintDescAttr($value, $data)
    {
        return $data['auto_print'] ? '开启' : '关闭';
    }
}