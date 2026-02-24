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

namespace app\api\validate;

use app\common\basics\Validate;
use app\common\logic\SmsLogic;
use app\common\model\Client_;
use app\common\model\user\User;

class ChangeMobileValidate extends Validate
{
    protected $rule = [
        'mobile' => 'require|mobile',
        'new_mobile' => 'require|mobile|checkMobile',
    ];

    protected $message = [
        'mobile.require' => '参数缺失',
        'mobile.mobile' => '请填写正确的手机号',
        'new_mobile.mobile' => '请填写正确的手机号',
        'new_mobile.require' => '请填写手机号'
    ];


    public function sceneBinding()
    {
        $this->only(['new_mobile']);
    }


    protected function checkMobile($value, $rule, $data)
    {
        //检查新手机号是否已存在
        $user = User::where([
            ['mobile', '=', $value],
            ['id', '<>', $data['user_id']]
        ])->find();

        if ($user) {
            return '此手机号已被使用';
        }

        if (!isset($data['code'])) {
            return '请填写验证码';
        }

        $mobile = $data['new_mobile'];
        if (isset($data['action']) && 'change' == $data['action'] && $data['client'] != Client_::pc) {
            $mobile = $data['mobile'];
        }

        $res = SmsLogic::check($data['message_key'], $mobile, $data['code']);
        if (false === $res) {
            return SmsLogic::getError();
        }
        return true;
    }
}