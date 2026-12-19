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
  'MeshKey is a visual creation platform for artists, filmmakers and developers. Explore image and video models, try a prompt on the canvas or bring the same tools into your own app.':
    'MeshKey 是面向设计师、影像创作者和开发者的 AI 视觉创作平台。你可以在这里挑选图像和视频模型，在画布中试用提示词，也可以把创作能力接入自己的应用。',
  'Explore models': '探索模型',
  'Find a visual direction': '寻找画面风格',
  'Browse examples, pick a scene and see how framing, lighting and motion are described in the prompt.':
    '从画廊挑选喜欢的场景，看看提示词如何描述构图、光线和镜头运动。',
  'Inspiration gallery': '灵感画廊',
  'Work on the canvas': '在画布上创作',
  'Choose a model, edit the prompt and add any required reference media. Check the credit estimate before you submit.':
    '选择模型，调整提示词，按需添加参考素材。提交前可以查看本次生成预计消耗的积分。',
  'Open canvas': '进入画布',
  'Build with the API': '接入自己的应用',
  'Use the examples to submit an image, video or enhancement task and check its progress with the task ID.':
    '参考调用示例提交图片、视频或增强任务，再用任务编号查询进度。',
  'API guide': '接入指南',
  'Choose a topic and describe what you need. For a task issue, include the model, task ID and approximate time.':
    '选择主题并描述你的需求。如果是生成问题，请附上模型名称、任务编号和大致时间。',
  'Keep sensitive information private': '请保护敏感信息',
  'Leave out passwords, verification codes, API keys, identity documents and private media links.':
    '请勿提供密码、验证码、API 密钥、身份证件或私人素材链接。',
  Topic: '联系主题',
  'Canvas and generation': '画布与生成',
  'Account and credits': '账号与积分',
  'Model access': '模型权限申请',
  'Privacy and data requests': '隐私与数据请求',
  'Report content or a rights issue': '内容举报与权益申诉',
  'API and partnerships': 'API 接入与商务合作',
  Message: '留言内容',
  'What happened, and what did you expect?':
    '遇到了什么情况？你希望得到怎样的帮助？',
  'Which model do you need access to, and how do you plan to use it?':
    '请填写需要申请的模型名称和使用场景。',
  'Copy message': '复制留言',
  'Example address only. This inbox does not receive email.':
    '示例邮箱，暂不收件',
  'This page does not send your message.': '本页不会代你发送留言。',
  'On this page': '本页目录',
  'Updated December 19, 2026': '更新于 2026 年 12 月 19 日',
  'How MeshKey handles your account, creative materials and activity on the website, canvas and API.':
    '了解 MeshKey 如何处理你在网站、画布和 API 中使用的账号信息、创作素材和操作记录。',
  'These terms apply when you use the MeshKey website, canvas or API. Please read them before submitting a task.':
    '这些条款适用于 MeshKey 网站、画布和 API。提交创作任务前，请先阅读以下内容。',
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
      'Account and session information',
      '账号与登录信息',
      'When you register or sign in, MeshKey processes your username, the contact information you provide and sign-in records to identify your account, maintain your session and check access to models. The site uses cookies to keep you signed in.',
      '注册或登录时，MeshKey 会处理用户名、你提供的联系方式和登录记录，用于识别账号、保持会话并核对模型权限。网站通过 Cookie 维持登录状态。'
    ),
    section(
      'Prompts and reference media',
      '提示词与参考素材',
      'Requests for estimates or generation may include your prompt, model settings, files and media links. MeshKey may pass the data needed for the request to the selected model provider or a processing service. An estimate may require a provider to read a reference clip to determine its duration. Only share material that you have permission to provide.',
      '请求报价或生成时，提交的信息可能包括提示词、模型参数、文件和素材链接。MeshKey 可能将处理请求所需的数据交给所选模型的提供方或处理服务。部分任务在报价阶段就需要由提供方读取参考视频以确认时长。请只提交有权分享的素材。'
    ),
    section(
      'Task records and credits',
      '任务记录与积分',
      'MeshKey records information such as the model, task ID, submission time, status, result links, errors and credit usage. These records support task tracking, usage calculations and issue resolution. Technical logs can include request identifiers and network information for troubleshooting and detecting abuse.',
      'MeshKey 会记录模型、任务编号、提交时间、任务状态、结果链接、错误信息和积分用量，以便查询进度、核对消耗和处理问题。技术日志可能包含请求标识与网络信息，用于排查故障和识别滥用。'
    ),
    section(
      'Storage on your device',
      '设备上的数据',
      'Your browser can store language and theme preferences, canvas layout, saved drafts and temporary transfers from the model catalog. Anyone with access to the same browser profile may see local data. Save anything you need before clearing site data, which can also sign you out.',
      '浏览器可能保存语言与主题偏好、画布布局、你保存的草稿，以及从模型广场带入画布的临时内容。使用同一浏览器配置的人可能看到本地数据。清除站点数据可能导致退出登录和草稿丢失，请先备份需要保留的内容。'
    ),
    section(
      'Retention and service providers',
      '保存与服务提供方',
      'Result links can expire. Keep your own copy of important outputs. Clearing browser data does not erase task records on the server. Storage periods depend on the type of record, operational needs and the provider involved. Third-party services may apply their own data policies. Check with us before submitting sensitive material.',
      '结果链接可能失效，请自行保存重要作品。清除浏览器数据不会删除服务器上的任务记录。保存时间取决于记录类型、服务运行需要和参与处理的提供方。第三方服务可能适用各自的数据政策，提交敏感素材前请先联系我们确认。'
    ),
    section(
      'Your choices and requests',
      '你的选择与请求',
      'You can review profile information and usage records in your account. To ask about access, correction or deletion, choose the privacy topic on the contact page and describe the data involved. We may need to verify your account before handling a request. Please do not include secrets or private files in your first message.',
      '你可以在账号内查看个人资料和用量记录。如需咨询数据访问、更正或删除，请在联系页面选择隐私与数据请求，并说明涉及的数据。处理前可能需要核实账号归属。首次联系时请勿附上密钥或私密文件。'
    ),
  ],
  terms: [
    section(
      'Using MeshKey',
      '使用 MeshKey',
      'By using MeshKey, you agree to these terms. Use the service only if you can accept them and meet the age, location and eligibility requirements that apply to the selected model. Some models require a separate access review. Requesting access does not guarantee approval.',
      '使用 MeshKey 表示你接受本条款。使用前请确认你可以接受这些条款，并符合所选模型适用的年龄、地区和资格要求。部分模型需要单独审核，提交申请不代表一定获得权限。'
    ),
    section(
      'Account and API access',
      '账号与 API 访问',
      'Keep your sign-in details and API keys private. Use only accounts and permissions you are authorized to use. If you suspect a key has been exposed, revoke it, review recent activity and contact us about unfamiliar requests.',
      '请妥善保管登录信息和 API 密钥，仅使用已获授权的账号和权限。如果怀疑密钥泄露，请及时撤销密钥，检查近期用量，并就异常请求联系我们。'
    ),
    section(
      'Your materials and results',
      '素材与生成结果',
      'You must have permission to submit your inputs and to let MeshKey and its providers process them for the requested task. Obtain consent where needed for a person’s likeness or voice. Results can be inaccurate or similar to other work. Review them and check applicable model licenses and third-party rights before publication or commercial use.',
      '请确认你有权提交输入内容，并允许 MeshKey 及其服务提供方为完成任务处理这些内容。涉及他人肖像或声音时，请按需取得同意。生成结果可能存在错误或与其他作品相似。发布或商用前，请核对结果、适用的模型许可和相关第三方权益。'
    ),
    section(
      'Acceptable use',
      '使用规范',
      'Do not use MeshKey for fraud, harassment, exploitation of minors, non-consensual intimate content or violations of privacy or intellectual property. Do not bypass access checks, usage limits or safety measures, disrupt the service or attempt to access another person’s data.',
      '禁止利用 MeshKey 实施欺诈、骚扰、侵害未成年人、制作未经同意的私密内容，或侵犯他人隐私与知识产权。请勿绕过权限、用量限制或安全措施，干扰服务运行或尝试访问其他用户的数据。'
    ),
    section(
      'Estimates and credit usage',
      '报价与积分消耗',
      'Opening a model in the canvas loads an example without submitting a generation task. Check the inputs and estimate before confirming. API requests can submit tasks directly. Generation requires sufficient access and credits. Usage varies by model, parameters and processing results. Review your usage records and include the task ID if you have a question about a charge.',
      '在画布中打开模型示例不会提交生成任务。确认生成前请核对输入和预估积分。通过 API 调用时可以直接提交任务。生成需要相应权限和足够的可用积分。实际用量取决于模型、参数和处理结果。如对消耗有疑问，请查看用量记录并提供任务编号。'
    ),
    section(
      'Availability and changes',
      '服务可用性与变更',
      'Models, settings and availability may change as providers update their services. Tasks can fail and result links may expire. Keep your own copies of important work. MeshKey may restrict access to address abuse or security risks. Updates to these terms appear on this page with a revised date. Contact us to report a problem or ask for a review.',
      '随着服务提供方更新，模型、参数与可用性可能发生变化。任务可能失败，结果链接也可能过期，请自行备份重要作品。为处理滥用或安全风险，MeshKey 可能限制访问。条款变更会在本页更新并标注日期。如需反馈问题或申请复核，请联系我们。'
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
