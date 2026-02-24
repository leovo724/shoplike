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

namespace app\common\server\sms;

use app\common\server\ConfigServer;
use think\facade\Log;

/**
 * 短信驱动
 * Class Driver
 * @package app\common\server\smsEngine
 */
class Driver
{
    protected $config;
    protected $smsEngine;
    protected $defaultEngine;
    protected $error;

    public function getError()
    {
        return $this->error;
    }


    public function __construct()
    {
        $this->initialize();
    }


    /**
     * @notes 初始化配置
     * @throws \Exception
     * @author 段誉
     * @date 2022/1/10 15:47
     */
    public function initialize()
    {
        $defaultEngine = ConfigServer::get('sms_driver', 'default', '');
        if (empty($defaultEngine)) {
            throw new \Exception('请开启短信配置');
        }
        $this->defaultEngine = $defaultEngine;

        $classSpace = __NAMESPACE__ . '\\engine\\' . ucfirst($defaultEngine.'Sms');
        if (!class_exists($classSpace)) {
            throw new \Exception('对应短信配置类不存在');
        }

        $engineConfig = ConfigServer::get('sms_engine', $defaultEngine, []);
        if (empty($engineConfig)) {
            throw new \Exception('请在后台设置好('.$defaultEngine.')的配置');
        }
        $this->smsEngine = new $classSpace($engineConfig);
    }


    /**
     * Notes: 发送短信
     * @param $mobile
     * @param $data
     * @author 段誉(2021/6/22 0:42)
     * @return bool
     */
    public function send($mobile, $data)
    {
        try{
            $res = $this->smsEngine
                ->setMobile($mobile)
                ->setTemplateId($data['template_id'])
                ->setTemplateParam($data['param'])
                ->send();

            if (false === $res) {
                throw new \Exception($this->smsEngine->getError());
            }
            return $res;
        } catch (\Throwable $e) {
            Log::write($e->__toString(), 'sms_send_base_error');
            $this->error = $e->getMessage();
            return false;
        }
    }



}