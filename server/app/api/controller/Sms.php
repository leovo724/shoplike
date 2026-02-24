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
namespace app\api\controller;

use app\common\basics\Api;
use app\common\logic\SmsLogic;
use app\api\validate\SmsSend;
use app\common\server\JsonServer;

class Sms extends Api
{
    public $like_not_need_login = ['send'];

    /**
     * 发送短信
     */
    public function send()
    {
        $client = $this->client;
        $mobile = $this->request->post('mobile');
        $key = $this->request->post('key');
        (new SmsSend())->goCheck('', ['mobile' => $mobile, 'key' => $key,'client' => $client,'user_id' => $this->user_id]);
        $result = SmsLogic::send($mobile, $key, $this->user_id);
        if (true === $result) {
            return JsonServer::success('发送成功');
        }
        return JsonServer::error('发送失败');
    }
}