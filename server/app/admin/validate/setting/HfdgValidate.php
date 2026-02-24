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
namespace app\admin\validate\setting;

use app\common\basics\Validate;

class HfdgValidate extends Validate
{
    protected $rule = [
        'sys_id'                => [ 'require' ],
        'product_id'            => [ 'require' ],
        'huifu_id'              => [ 'require' ],
        'rsa_merch_private_key' => [ 'require' ],
        'rsa_merch_public_key'  => [ 'require' ],
        'rsa_huifu_public_key'  => [ 'require' ],
    ];
    
    protected $field = [
        'sys_id'                => '系统号',
        'product_id'            => '产品号',
        'huifu_id'              => '商户号',
        'rsa_merch_private_key' => '商户私钥',
        'rsa_merch_public_key'  => '商户公钥',
        'rsa_huifu_public_key'  => '汇付公钥',
    ];
    
    public function sceneDevSet()
    {
        return $this->only([
            'sys_id',
            'product_id',
            'huifu_id',
            'rsa_merch_private_key',
            'rsa_merch_public_key',
            'rsa_huifu_public_key',
        ]);
    }
}