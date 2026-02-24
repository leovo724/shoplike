<?php
// +----------------------------------------------------------------------
// | likeshop100%开源免费商用商城系统
// +----------------------------------------------------------------------
// | 欢迎阅读学习系统程序代码，建议反馈是我们前进的动力
// | 开源版本可自由商用，可去除界面版权logo
// | 商业版本务必购买商业授权，以免引起法律纠纷
// | 禁止对系统程序代码以任何目的，任何形式的再发布
// | gitee下载：https://gitee.com/likeshop_gitee
// | github下载：https://github.com/likeshop-github
// | 访问官网：https://www.likeshop.cn
// | 访问社区：https://home.likeshop.cn
// | 访问手册：http://doc.likeshop.cn
// | 微信公众号：likeshop技术社区
// | likeshop团队 版权所有 拥有最终解释权
// +----------------------------------------------------------------------
// | author: likeshopTeam
// +----------------------------------------------------------------------
namespace app\common\enum;
/**
 * 小票打印机类型
 * Class PrinterEnum
 * @package app\common\enum
 */
class PrinterEnum {
    const LYL_PRINTER = 'YLYP';

    /**
     * @notes 获取小票打印机列表
     * @param bool $from
     * @return array|mixed|string
     * @author cjhao
     * @date 2021/9/30 10:23
     */
    public static function getPrinterDesc($from = true)
    {
        $desc = [
            self::LYL_PRINTER => '易联云',
        ];
        if(true === $from){
            return $desc;
        }
        return $desc[$from] ?? '';

    }

}