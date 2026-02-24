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

class ShopAdEnum
{
    // 移动端
    const TERMINAL_MOBILE    = 1;
    // PC端
    const TERMINAL_PC        = 2;
    
    // 位置 店铺主页
    const PLACE_SHOP_HOME = 1;
    
    static function getPlaceDesc($from = true)
    {
        $desc = [
            self::PLACE_SHOP_HOME    => '店铺主页',
        ];
        
        return $from === true ? $desc : ($desc[$from] ?? '');
    }
    
    static function getTerminal($from = true)
    {
        $desc = [
            self::TERMINAL_MOBILE    => '移动端',
            self::TERMINAL_PC        => 'PC端',
        ];
        
        return $from === true ? $desc : ($desc[$from] ?? '');
    }
    
    static function getLinkPage(): array
    {
        return [
            // [
            //     'name'  => '店铺信息',
            //     'list'  => [
            //         [
            //             'name'  => '店铺页面',
            //             'type'  => 'shop',
            //         ],
            //     ],
            // ],
            [
                'name'  => '商品信息',
                'list'  => [
                    [
                        'name'  => '商品列表',
                        'type'  => 'goods',
                    ],
                    // [
                    //     'name'  => '商品分类',
                    //     'type'  => 'goods_category',
                    // ],
                ],
            ],
        ];
    }
    
    static function getShopLinkPaths(): array
    {
        return [
            [
                'name'      => '店铺首页',
                'path'      => '/pages/store_index/store_index',
            ],
            [
                'name'      => '店铺信息',
                'path'      => '/pages/store_detail/store_detail',
            ],
        ];
    }
    
    static function getShopGoodsListPath(): string
    {
        return '/pages/goods_details/goods_details';
    }
    
    static function getShopGoodsCategoryPath(): string
    {
        return '/pages/store_index/store_index';
    }
}