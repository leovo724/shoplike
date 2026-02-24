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

class ShopWithdrawEnum
{
    const TYPE_BANK     = 0;
    const TYPE_ALIPAY   = 10;
    
    const TYPE_ARR = [
        self::TYPE_BANK,
        self::TYPE_ALIPAY,
    ];
    
    const TYPE_TEXT_ARR = [
        self::TYPE_BANK     => '银行卡',
        self::TYPE_ALIPAY   => '支付宝',
    ];
    
    const TYPE_TEXT_ARR2 = [
        [
            self::TYPE_BANK,
            '银行卡'
        ],
        [
            self::TYPE_ALIPAY,
            '支付宝'
        ],
    ];
    
    static function getTypeText($from = true){
        $desc = static::TYPE_TEXT_ARR;
        
        if(true === $from){
            return $desc;
        }
        
        return $desc[$from] ?? '';
    }

    static function type_text_arr3(array $types) : array
    {
        $result = [];
    
        foreach (static::TYPE_TEXT_ARR2 as $item) {
            if (in_array($item[0], $types)) {
                $result[] = $item;
            }
        }
        
        return $result;
    }
}