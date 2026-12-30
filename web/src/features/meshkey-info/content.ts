/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import i18next from 'i18next'

export const supportEmail = 'support@meshkey.ai'
export const partnershipsEmail = 'info@meshkey.ai'

export const titles = {
  about: 'About Us',
  contact: 'Contact Us',
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
} as const

// Keep these long-form translations in the page chunk, outside the initial app bundle.
const zh: Record<string, string> = {
  'About Us': '关于我们',
  'Contact Us': '联系我们',
  'Privacy Policy': '隐私政策',
  'Terms of Service': '服务条款',
  'MeshKey brings image and video models together in one place. Create on the canvas, or use the API to bring the same tools into your product.':
    'MeshKey 为创作者和开发者提供多种 AI 图像与视频模型。你可以直接在画布上创作，也可以通过 API 将这些模型接入自己的产品。',
  'Explore models': '探索模型',
  'Find a visual direction': '寻找灵感',
  'See how a prompt shapes the framing, light and motion of a shot.':
    '从画廊里的作品出发，看看提示词如何影响构图、光线和镜头运动。',
  'Inspiration gallery': '灵感画廊',
  'Work on the canvas': '在画布上创作',
  'Add a reference, adjust the settings and check the credit estimate before you generate.':
    '添加参考素材，调整生成参数，提交前查看预计消耗的积分。',
  'Open canvas': '进入画布',
  'Build with the API': '接入 API',
  'Use our examples to submit a task and retrieve the result with its ID.':
    '跟随代码示例提交生成任务，再用任务编号查询结果。',
  'API guide': '接入指南',
  'Email our support team for help with MeshKey, or get in touch to discuss a partnership.':
    '使用中遇到问题，请联系售后支持。如有合作计划，欢迎给商务团队写信。',
  'After-sales and technical support': '售后与技术支持',
  'For account, billing, generation and API issues, or to make a privacy request.':
    '处理账号、账单、生成任务和 API 调用问题，也受理隐私与数据请求。',
  'Business partnerships': '商务合作',
  'For enterprise access, model partnerships and project proposals.':
    '洽谈企业接入、模型合作与联合项目。',
  'Copy {{email}}': '复制 {{email}}',
  'Copy email address': '复制邮箱地址',
  'Leave out passwords, verification codes, API keys and private media links.':
    '请勿提供密码、验证码、API 密钥或私人素材链接。',
  Topic: '联系主题',
  'Canvas and generation': '画布与生成',
  'Account and credits': '账号与积分',
  'Model access': '模型权限申请',
  'API support': 'API 技术支持',
  'Privacy and data requests': '隐私与数据请求',
  'Report content or a rights issue': '内容举报与权益申诉',
  Message: '留言内容',
  'For a generation issue, include the model, task ID and approximate time.':
    '如遇生成问题，请附上模型名称、任务编号和大致时间。',
  'Tell us about your team, your project and how you would like to work together.':
    '请简单介绍你的团队、项目和希望的合作方式。',
  'Which model do you need access to, and how do you plan to use it?':
    '请填写需要申请的模型名称和使用场景。',
  'How can we help?': '请描述你需要的帮助。',
  'Copy message': '复制留言',
  'Open email app': '打开邮箱写信',
  'Review and send your email to {{email}} in your email app.':
    '将在邮件应用中打开草稿，请确认后发送给 {{email}}。',
  'On this page': '本页目录',
  'Updated December 30, 2026': '更新于 2026 年 12 月 30 日',
  'How MeshKey handles your account, creative materials and activity on the website, canvas and API.':
    '了解 MeshKey 如何处理你在网站、画布和 API 中使用的账号信息、创作素材和操作记录。',
  'These terms cover access to MeshKey, how credits are charged and your responsibilities when using the canvas or API.':
    '本条款说明 MeshKey 的使用条件、积分结算方式，以及通过画布或 API 创作时的权利和责任。',
}

type Section = {
  title: string
  body: string
}

function section(
  title: string,
  translatedTitle: string,
  body: string,
  translatedBody: string
): Section {
  zh[title] = translatedTitle
  zh[body] = translatedBody
  return { title, body }
}

export const documents = {
  privacy: [
    section(
      'Information we collect',
      '我们收集的信息',
      'When you create an account, we process your username, email address and any profile details you provide. If you use a third-party sign-in service, we receive the account details you authorize it to share. When you use a model, we record the task ID, model, settings, time, status and credit usage. A payment can also create an order number, amount and payment status.',
      '注册时，我们会处理用户名、邮箱和你填写的个人资料。使用第三方账号登录时，我们会接收你授权提供的账号信息。使用模型时，系统会记录任务编号、模型、参数、时间、状态和积分消耗。购买套餐或支付时，还会产生订单号、金额和支付状态等记录。'
    ),
    section(
      'How we use information',
      '信息的用途',
      'We use these details to sign you in, check model access, estimate costs, run tasks and show your results. Usage records help us settle charges and investigate billing questions. We may use your email to verify your account, help you regain access, send service notices or respond to requests.',
      '我们用这些信息验证身份、核对模型权限、估算费用、执行任务并展示结果。用量记录用于积分结算和账单核对。我们也可能通过邮箱验证账号、协助找回密码、发送服务通知或回复你的咨询。'
    ),
    section(
      'Models and service providers',
      '模型与第三方服务',
      'To complete a request, we may send your prompt, reference media, file links and settings to the selected model or media provider. Even a price estimate may require a provider to read a reference video to measure its length. Hosting, payment and email providers may process the details needed for their part of the service. Check the relevant provider’s policies before submitting sensitive material.',
      '为完成请求，我们可能将提示词、参考素材、文件链接和参数发送给所选模型或媒体处理服务商。部分任务在报价时就需要服务商读取参考视频以确定时长。托管、支付和邮件服务商也可能处理完成相应服务所需的信息。提交敏感素材前，请先了解相关服务商的数据处理规则。'
    ),
    section(
      'Storage and retention',
      '数据保存与删除',
      'Result links can expire. Download important work promptly. How long records are kept depends on their purpose, the provider and applicable requirements. We may need to keep some order and security records after you close your account to resolve disputes, reconcile payments or meet legal obligations. Clearing your browser does not delete server records.',
      '生成结果的链接可能失效，请及时下载重要作品。记录的保存时间取决于处理目的、服务商和适用要求。注销账号后，为处理争议、核对账款或履行法定义务，部分订单与安全记录可能仍需保留。清除浏览器数据不会删除服务器上的记录。'
    ),
    section(
      'Account and data security',
      '账号与数据安全',
      'We use sign-in checks, access controls and request limits to help protect accounts. Security logs can include IP addresses, browser or client information, request IDs and error details. If you suspect an API key has leaked, revoke it immediately, check recent activity and report any unfamiliar charges.',
      '我们通过身份验证、权限控制和请求限流保护账号。安全日志可能包含 IP 地址、浏览器或客户端信息、请求编号和错误详情。如果怀疑 API 密钥泄露，请立即撤销密钥，核查近期用量，并向我们反馈异常扣费。'
    ),
    section(
      'Your choices and rights',
      '你的选择与权利',
      'You can review your profile and usage history in your account. To request a copy, correction or deletion of personal data, withdraw consent or raise an objection, contact support and describe the records involved. We may ask you to verify your identity. Some requests are subject to legal exceptions.',
      '你可以在账号内查看个人资料与用量记录。如需查阅、复制、更正或删除个人信息，撤回授权或提出异议，请联系支持团队并说明涉及的记录。为保护账号，我们可能需要核实你的身份。部分请求可能受到适用法律规定的限制。'
    ),
    section(
      'International processing',
      '跨境处理',
      'Your chosen model, payment service or hosting provider may process information in a different country or region. The destination depends on the service you use. Contact us before uploading material if you need to confirm where a particular request may be processed.',
      '你选择的模型、支付或托管服务可能在其他国家或地区处理信息。具体处理地点取决于所用服务。如果素材对存储或处理地点有要求，请在上传前联系我们确认。'
    ),
    section(
      'Children and young people',
      '未成年人保护',
      'Follow the age requirements for your region and the models you use. Do not submit a child’s personal information without the necessary permission. A parent or guardian who believes a child’s information was submitted improperly can contact support to request a review or removal.',
      '请遵守所在地区及所选模型的年龄要求。未经必要授权，请勿提交未成年人的个人信息。监护人如发现未成年人信息被不当提交，可联系支持团队申请核查或删除。'
    ),
    section(
      'Cookies and browser storage',
      'Cookie 与浏览器存储',
      'Cookies help keep you signed in. Your browser may store your language, theme, canvas layout, drafts and temporary transfers from the model catalog. Other people using the same browser profile may see these items. Blocking cookies can prevent sign-in. Back up local drafts before clearing site data.',
      '网站使用 Cookie 维持登录状态。浏览器可能保存语言、主题、画布布局、草稿和从模型广场带入画布的临时内容。共用同一浏览器配置的人可能看到这些数据。禁用 Cookie 可能影响登录，清除站点数据前请先备份本地草稿。'
    ),
    section(
      'Policy updates',
      '政策更新',
      'We may update this policy as our models, service providers or data practices change. The date at the top of this page identifies the latest revision. We will provide additional notice or request consent where required.',
      '当模型、服务商或数据处理方式发生变化时，我们可能修订本政策。页面顶部标注最近更新日期。需要另行通知或征得同意时，我们会按适用要求处理。'
    ),
    section(
      'Privacy enquiries',
      '隐私问题与联系渠道',
      'For a privacy request, email MeshKey support with the account or task concerned and the action you would like us to take. Please leave passwords, API keys and private files out of your message.',
      '如有隐私问题，请向 MeshKey 支持团队发送邮件，说明相关账号或任务，以及希望我们处理的事项。请勿附上密码、API 密钥或私密文件。'
    ),
  ],
  terms: [
    section(
      'Agreement and eligibility',
      '条款适用与使用资格',
      'These terms apply to the MeshKey website, canvas and API. By creating an account or using these services, you agree to the terms. Please also read our Privacy Policy. If you use MeshKey for an organization, make sure you have authority to act for it. Follow the age and regional requirements for each service.',
      '本条款适用于 MeshKey 网站、画布和 API。注册账号或使用服务即表示你同意本条款，请同时阅读《隐私政策》。代表机构使用时，请确认你已获得授权，并遵守各项服务的年龄和地区要求。'
    ),
    section(
      'How MeshKey works',
      '服务内容与模型权限',
      'MeshKey connects you to image, video and media processing models. You can compare models, create on the canvas or submit tasks through the API. Some models require separate approval. A plan purchase does not automatically grant access to restricted models. Result links may expire, so save your work promptly.',
      'MeshKey 提供图像、视频生成和媒体处理服务。你可以在模型广场比较模型，在画布中创作，或通过 API 提交任务。部分模型需要单独申请权限，购买套餐不会自动开通受限模型。生成结果链接可能失效，请及时保存作品。'
    ),
    section(
      'Acceptable use',
      'API 与内容使用规范',
      'Respect provider policies, account permissions and rate limits. Do not bypass safeguards, interfere with the service, access another person’s data or give unauthorized parties your API keys. Do not create or distribute illegal, fraudulent, abusive or infringing material, sexual content involving minors, or intimate images without consent. These rules also apply to restricted models and reference files.',
      '请遵守模型提供方的使用规则、账号权限和请求频率限制。禁止绕过安全措施、干扰服务、访问他人数据或向未获授权的人提供 API 密钥。不得制作或传播违法、欺诈、骚扰、侵权内容，涉及未成年人的色情内容或未经同意的私密影像。受限模型和参考素材同样适用这些规则。'
    ),
    section(
      'Plans, payments and credits',
      '套餐、付款与积分',
      'Check the price, included credits, validity and reset rules on the purchase page. Opening an example on the canvas does not start a paid generation. Check the estimate before confirming. An API call can submit a task directly. MeshKey may reserve credits at submission and settle usage according to the model, parameters and processing result.',
      '购买前请核对页面显示的价格、积分额度、有效期与重置规则。在画布中打开示例不会发起付费生成，确认生成前请核对报价。API 调用可直接提交任务。系统可能在提交时预扣积分，再根据模型、参数及处理结果结算。'
    ),
    section(
      'Refunds and billing disputes',
      '退款与账单异议',
      'For an unexpected charge, a failed task or a refund request, send support your order or task ID, the approximate time and a description. We check purchase terms, payment status and actual usage against the records. Returning reserved credits to your account is separate from refunding a payment. Applicable consumer rights remain in effect.',
      '如遇异常扣费、任务失败或需要申请退款，请向售后支持提供订单号或任务编号、大致时间和问题描述。我们会依据购买时的条件、支付状态及实际用量核查。退回预扣积分与退还已支付款项是两种不同的处理方式。你依法享有的消费者权益不受影响。'
    ),
    section(
      'Account and API security',
      '账号与密钥安全',
      'Keep passwords and verification codes private. Keep API keys on your server and out of public repositories and client code. If you notice unexpected activity, revoke exposed keys, update your password and contact us with the relevant request IDs.',
      '请妥善保管密码和验证码，将 API 密钥保存在服务端，避免写入公开仓库或客户端代码。发现异常调用时，请撤销可能泄露的密钥、更新密码，并提供相关请求编号以便核查。'
    ),
    section(
      'Availability and support',
      '服务可用性与支持',
      'Providers may change models or interrupt service during maintenance. A task may queue, fail or take longer than expected. If a request times out, check its status and usage history before submitting it again to avoid duplicate tasks. For help, include the model name and task ID.',
      '服务商可能调整模型或因维护暂时中断服务，任务可能排队、失败或耗时超出预期。遇到超时，请先查询任务状态和用量记录，再决定是否重试，以免重复提交。需要帮助时，请提供模型名称和任务编号。'
    ),
    section(
      'Content and intellectual property',
      '素材、成果与知识产权',
      'You keep the rights you hold in your inputs. You authorize MeshKey and its providers to process them as needed to perform the task. Obtain permission to use another person’s work, image or voice. Before publishing or selling a result, check the model license and any third-party rights. Different users may receive similar results.',
      '你保留对输入素材原有的权利，并授权 MeshKey 及服务商在完成任务所需的范围内处理素材。使用他人作品、肖像或声音前，请取得必要授权。生成结果可能与其他作品相似，发布或商用前请核对模型许可和第三方权益。'
    ),
    section(
      'Privacy and third-party data',
      '隐私与第三方数据',
      'Our Privacy Policy describes how account, request and payment information is handled. If your app submits material on behalf of others, explain the processing to them and obtain any necessary permissions before sending their data.',
      '《隐私政策》说明我们如何处理账号、请求与支付信息。如果你的应用代他人提交素材，请先向对方说明数据处理方式，并在传输前取得必要授权。'
    ),
    section(
      'Results and responsibility',
      '结果审核与责任',
      'Generated content may contain mistakes or be unsuitable for your intended use. Check the result before relying on it and keep a backup. MeshKey cannot guarantee a specific creative result or uninterrupted access to third-party models. Nothing in these terms limits liability that cannot lawfully be excluded.',
      '生成内容可能存在错误，也可能不符合你的用途。使用前请自行审核并备份。MeshKey 无法保证特定的创作效果，也无法保证第三方模型始终可用。本条款不排除依法不能免除的责任。'
    ),
    section(
      'Changes to these terms',
      '条款变更',
      'When our services or rules change, we may revise these terms. The latest version and revision date appear on this page. Review any notices that affect your plan or model access before you continue using the affected service.',
      '服务或规则发生变化时，我们可能修订条款，本页会列出最新版本及更新时间。继续使用相关服务前，请留意涉及套餐或模型权限的通知。'
    ),
    section(
      'Closing or restricting an account',
      '账号注销与访问限制',
      'Before requesting account closure, download your work, check unfinished tasks and resolve outstanding payments or refund requests. We may restrict access to investigate suspected abuse, unauthorized use or payment issues. Contact support to request a review.',
      '申请注销账号前，请备份作品、检查未完成的任务，并处理待支付订单或退款申请。发生疑似滥用、未经授权的调用或支付异常时，我们可能限制相关访问以进行核查。你可以联系支持团队申请复核。'
    ),
    section(
      'Questions and disputes',
      '争议处理与联系方式',
      'If you have a question about these terms or disagree with how a request was handled, write to MeshKey support with the relevant records and the outcome you are seeking. If we cannot resolve the matter together, you may use the remedies available under applicable law.',
      '如对条款或处理结果有异议，请向 MeshKey 支持团队提供相关记录和你的诉求，以便双方核查、协商。协商未能解决时，你仍可依法寻求其他救济。'
    ),
  ],
}

const namespace = 'meshkey-info'
function registerTranslations(): void {
  const en = Object.fromEntries(Object.keys(zh).map((key) => [key, key]))
  i18next.addResourceBundle('en', namespace, en)
  i18next.addResourceBundle('zhCN', namespace, zh)
  i18next.addResourceBundle('zhTW', namespace, zh)
}

if (i18next.isInitialized) registerTranslations()
else i18next.on('initialized', registerTranslations)
