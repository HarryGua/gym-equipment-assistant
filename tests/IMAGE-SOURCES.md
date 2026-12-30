# 健身器械本地图片来源与许可

本批共 **10 张**，来自 **Wikimedia Commons**；台账更新于 `2026-12-30T17:47:46+08:00`。逐张机器可读字段见 [image-sources.json](image-sources.json)。

## 数量与验证

| 预期器械 ID | 中文类别 | 数量 |
|---|---|---:|
| `cable_crossover` | 龙门架 / 功能训练器 | 1 |
| `lat_pulldown` | 高位下拉机 | 1 |
| `leg_curl` | 腿弯举机 | 2 |
| `leg_extension` | 腿屈伸机 | 1 |
| `leg_press` | 腿举机 | 2 |
| `seated_chest_press` | 坐姿推胸机 | 1 |
| `seated_row` | 坐姿划船机 | 1 |
| `shoulder_press` | 肩推机 | 1 |

格式包括 JPEG 与 PNG。所有文件均已实际下载，使用 Pillow 执行 `verify()` 并重新打开读取尺寸；最短边均不小于 320px。逐张 SHA-256、字节数和尺寸均与台账一致；字节哈希无重复，dHash 未发现距离 ≤12 的相近图片对。

本批没有许可不明的图片，因此没有 `redistribution=false` 的记录，也没有需要因许可不明而仅保留本地的文件。`redistribution=true` 仅表示来源声明的开放许可允许在遵守条款的前提下再分发，**不等于无条件自由商用，也不等于放弃署名或相同方式共享义务**。

## 重要限制与风险

- 当前执行模型不能接收图片输入，未调用视觉模型，也未声称完成人工看图。相关性与预期标签依据 Commons 文件标题、原始描述和分类推断；正式用于视觉评分前，应逐张实际查看，确认器械、场景及是否存在人物遮挡。`vision_observation` 不应由这些预期标签反填。
- `chest-press-001` 是户外坐姿推胸器械，不能代表室内配重式推胸机的全部外观；`leg-curl-002` 是动作插图，不是场馆实拍。
- `seated-row-001` 等图片含人物；开放图片许可不当然覆盖肖像权、隐私权或其他人格权。若公开传播或用于商业产品，需按使用场景另行评估。
- `leg-extension-001` 与 `leg-curl-001` 的 Commons 作者字段为“无机器可读作者，GeorgeStepanek 基于版权声明被推定”。署名时应保留这一限定，并以来源页后续更正为准。
- 商标、品牌铭牌、场地装饰及其他独立权利不在图片版权许可的自动保证范围内；本台账未核验这些权利。
- 本批只覆盖上表 8 类；史密斯架、其他高位下拉/坐姿划船等更多样本未纳入。没有使用 Kaggle 凭证、Openverse 或厂商内部测试图。

## 来源与署名明细

以下作者、许可与描述取自下载时的 Commons `imageinfo` / `extmetadata`。实际获取链接可能是 Wikimedia 生成的缩略图；原始文件链接另行保留。完整 `author_html`、原始尺寸、来源分类与描述见 JSON 台账。除 Wikimedia 服务器按比例生成缩略图外，未对收录文件做本地像素编辑；再分发这些缩放版本时，应按许可要求注明尺寸调整，并继续遵守相应许可（包括 BY-SA 的相同方式共享要求）。

### `cable-crossover-001`

- 文件：[`cable-crossover-001.jpg`](images/cable-crossover-001.jpg)；预期标签：`cable_crossover`；1280×960；471639 bytes。
- 来源页：[File:Functional Trainer Exercise Machine at Gym.jpg](https://commons.wikimedia.org/wiki/File:Functional_Trainer_Exercise_Machine_at_Gym.jpg)
- 作者 / 署名：KeepActive Australia from Melbourne, VIC, Australia
- 许可：[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- 下载时间：`2026-12-30T17:46:24+08:00`；[本次实际获取直链](https://thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/Functional_Trainer_Exercise_Machine_at_Gym.jpg/1280px-Functional_Trainer_Exercise_Machine_at_Gym.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail)；[原始文件链接](https://upload.wikimedia.org/wikipedia/commons/e/eb/Functional_Trainer_Exercise_Machine_at_Gym.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original)
- SHA-256：`3f0404ba0f8ac9db9f16c8759aaa2204a033126d19238093f9051bbf340ab24b`
- 筛选备注：来源描述为Functional Trainer Dual Cable Cross Exercise Machine；功能训练器/双滑轮钢线结构。 已通过来源标题/描述/分类进行器械相关性筛选；当前模型不能读取图片，未声称完成人工视觉复核。

### `chest-press-001`

- 文件：[`chest-press-001.jpg`](images/chest-press-001.jpg)；预期标签：`seated_chest_press`；1280×960；553670 bytes。
- 来源页：[File:Outdoor seated press machine.jpg](https://commons.wikimedia.org/wiki/File:Outdoor_seated_press_machine.jpg)
- 作者 / 署名：MSDN.WhiteKnight
- 许可：[CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en)
- 下载时间：`2026-12-30T17:45:32+08:00`；[本次实际获取直链](https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/Outdoor_seated_press_machine.jpg/1280px-Outdoor_seated_press_machine.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail)；[原始文件链接](https://upload.wikimedia.org/wikipedia/commons/b/b3/Outdoor_seated_press_machine.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original)
- SHA-256：`1bc1766d968660929cf80e32770aeca0dc2ee7ee66ad992d661a7c80d8dcf235`
- 筛选备注：来源描述明确为户外seated chest press；不是室内配重式器械，外观可能不同。 已通过来源标题/描述/分类进行器械相关性筛选；当前模型不能读取图片，未声称完成人工视觉复核。

### `lat-pulldown-001`

- 文件：[`lat-pulldown-001.jpg`](images/lat-pulldown-001.jpg)；预期标签：`lat_pulldown`；1280×2276；767337 bytes。
- 来源页：[File:Lat Pull down Machine.jpg](https://commons.wikimedia.org/wiki/File:Lat_Pull_down_Machine.jpg)
- 作者 / 署名：SAgbley
- 许可：[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- 下载时间：`2026-12-30T17:45:54+08:00`；[本次实际获取直链](https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Lat_Pull_down_Machine.jpg/1280px-Lat_Pull_down_Machine.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail)；[原始文件链接](https://upload.wikimedia.org/wikipedia/commons/b/b1/Lat_Pull_down_Machine.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original)
- SHA-256：`6a4b26885641cdecd0078ce5e093761d66e30729af475b37ea2c8a4620db6a92`
- 筛选备注：来源标题为Lat Pull down Machine，分类含Pulldown machines；竖图。 已通过来源标题/描述/分类进行器械相关性筛选；当前模型不能读取图片，未声称完成人工视觉复核。

### `leg-curl-001`

- 文件：[`leg-curl-001.jpg`](images/leg-curl-001.jpg)；预期标签：`leg_curl`；768×384；76413 bytes。
- 来源页：[File:LyingLegCurlMachineExercise.JPG](https://commons.wikimedia.org/wiki/File:LyingLegCurlMachineExercise.JPG)
- 作者 / 署名：No machine-readable author provided. GeorgeStepanek assumed (based on copyright claims).
- 许可：[CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/)
- 下载时间：`2026-12-30T17:46:16+08:00`；[本次实际获取直链](https://upload.wikimedia.org/wikipedia/commons/c/c6/LyingLegCurlMachineExercise.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled)；[原始文件链接](https://upload.wikimedia.org/wikipedia/commons/c/c6/LyingLegCurlMachineExercise.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original)
- SHA-256：`875d8860b54971a87fce7ec770b418e260feda052f73a3d3fddc1a0101790011`
- 筛选备注：来源标题为LyingLegCurlMachineExercise；768×384，达到下限但纵向空间较小；作者字段为基于版权声明的推定。 已通过来源标题/描述/分类进行器械相关性筛选；当前模型不能读取图片，未声称完成人工视觉复核。

### `leg-curl-002`

- 文件：[`leg-curl-002.png`](images/leg-curl-002.png)；预期标签：`leg_curl`；599×900；48523 bytes。
- 来源页：[File:Seated-leg-curl-1.png](https://commons.wikimedia.org/wiki/File:Seated-leg-curl-1.png)
- 作者 / 署名：Everkinetic
- 许可：[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0)
- 下载时间：`2026-12-30T17:46:38+08:00`；[本次实际获取直链](https://upload.wikimedia.org/wikipedia/commons/3/3e/Seated-leg-curl-1.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled)；[原始文件链接](https://upload.wikimedia.org/wikipedia/commons/3/3e/Seated-leg-curl-1.png?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original)
- SHA-256：`9c9594e710974bfba353406407e4d30fa57bbf91db393295869872db00dddf83`
- 筛选备注：Everkinetic训练动作插图而非场馆照片；来源标题为Seated-leg-curl-1，可用于区分插图域；与其他照片非重复。 已通过来源标题/描述/分类进行器械相关性筛选；当前模型不能读取图片，未声称完成人工视觉复核。

### `leg-extension-001`

- 文件：[`leg-extension-001.jpg`](images/leg-extension-001.jpg)；预期标签：`leg_extension`；512×384；60632 bytes。
- 来源页：[File:LegExtensionMachineExercise.JPG](https://commons.wikimedia.org/wiki/File:LegExtensionMachineExercise.JPG)
- 作者 / 署名：No machine-readable author provided. GeorgeStepanek assumed (based on copyright claims).
- 许可：[CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/)
- 下载时间：`2026-12-30T17:46:08+08:00`；[本次实际获取直链](https://upload.wikimedia.org/wikipedia/commons/3/36/LegExtensionMachineExercise.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled)；[原始文件链接](https://upload.wikimedia.org/wikipedia/commons/3/36/LegExtensionMachineExercise.JPG?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original)
- SHA-256：`f3b1ecbfc1af0398f411cd35f5631d5ac704da2eadc5ba0c0683d3748557973c`
- 筛选备注：来源标题为LegExtensionMachineExercise；512×384，达到320px下限但清晰度有限；作者字段为基于版权声明的推定。 已通过来源标题/描述/分类进行器械相关性筛选；当前模型不能读取图片，未声称完成人工视觉复核。

### `leg-press-001`

- 文件：[`leg-press-001.jpg`](images/leg-press-001.jpg)；预期标签：`leg_press`；1280×960；328425 bytes。
- 来源页：[File:Leg Press Machine.jpg](https://commons.wikimedia.org/wiki/File:Leg_Press_Machine.jpg)
- 作者 / 署名：Paulmcdonald
- 许可：[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- 下载时间：`2026-12-30T17:45:16+08:00`；[本次实际获取直链](https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9f/Leg_Press_Machine.jpg/1280px-Leg_Press_Machine.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail)；[原始文件链接](https://upload.wikimedia.org/wikipedia/commons/9/9f/Leg_Press_Machine.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original)
- SHA-256：`ea0174df7017487de2378255b4cfa61ef60f9402b89e2be6bd0d7669f4c942fc`
- 筛选备注：来源描述为Loaded leg press machine；室内/场馆场景。 已通过来源标题/描述/分类进行器械相关性筛选；当前模型不能读取图片，未声称完成人工视觉复核。

### `leg-press-002`

- 文件：[`leg-press-002.jpg`](images/leg-press-002.jpg)；预期标签：`leg_press`；1280×960；227212 bytes。
- 来源页：[File:Leg press machine loaded with plates.jpg](https://commons.wikimedia.org/wiki/File:Leg_press_machine_loaded_with_plates.jpg)
- 作者 / 署名：Teemeah
- 许可：[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- 下载时间：`2026-12-30T17:45:15+08:00`；[本次实际获取直链](https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Leg_press_machine_loaded_with_plates.jpg/1280px-Leg_press_machine_loaded_with_plates.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail)；[原始文件链接](https://upload.wikimedia.org/wikipedia/commons/5/57/Leg_press_machine_loaded_with_plates.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original)
- SHA-256：`dd97399b6575df6ef29f17ae65dbfc329abb07e60155367fbf1c2a3bd9812bdc`
- 筛选备注：来源标题与分类均为Leg press machine。 已通过来源标题/描述/分类进行器械相关性筛选；当前模型不能读取图片，未声称完成人工视觉复核。

### `seated-row-001`

- 文件：[`seated-row-001.jpg`](images/seated-row-001.jpg)；预期标签：`seated_row`；1200×834；160573 bytes。
- 来源页：[File:Woman using a seated cable row machine at the gym.jpg](https://commons.wikimedia.org/wiki/File:Woman_using_a_seated_cable_row_machine_at_the_gym.jpg)
- 作者 / 署名：Miguel Angel Omaña Rojas
- 许可：[CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en)
- 下载时间：`2026-12-30T17:45:40+08:00`；[本次实际获取直链](https://upload.wikimedia.org/wikipedia/commons/0/0a/Woman_using_a_seated_cable_row_machine_at_the_gym.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled)；[原始文件链接](https://upload.wikimedia.org/wikipedia/commons/0/0a/Woman_using_a_seated_cable_row_machine_at_the_gym.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original)
- SHA-256：`eb4788dd9ba6cd43c78034c01980540f22bfdb79a2d061d75b833c0308886c83`
- 筛选备注：来源描述为使用seated cable row machine；人物正在使用器械，CC0。 已通过来源标题/描述/分类进行器械相关性筛选；当前模型不能读取图片，未声称完成人工视觉复核。

### `shoulder-press-001`

- 文件：[`shoulder-press-001.jpg`](images/shoulder-press-001.jpg)；预期标签：`shoulder_press`；1280×1700；347901 bytes。
- 来源页：[File:Shoulder Press.jpg](https://commons.wikimedia.org/wiki/File:Shoulder_Press.jpg)
- 作者 / 署名：Aliva Sahoo
- 许可：[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0)
- 下载时间：`2026-12-30T17:45:44+08:00`；[本次实际获取直链](https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Shoulder_Press.jpg/1280px-Shoulder_Press.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail)；[原始文件链接](https://upload.wikimedia.org/wikipedia/commons/2/23/Shoulder_Press.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original)
- SHA-256：`de98cc9be05489c7504d01f1d76aee659d1d119a12618c121a48b977d9e527a6`
- 筛选备注：来源描述为seat and plate-loaded arms的shoulder press machine；竖图。 已通过来源标题/描述/分类进行器械相关性筛选；当前模型不能读取图片，未声称完成人工视觉复核。

## 检索失败与未采用来源

部分 Wikimedia 搜索请求返回 `cirrussearch-too-busy-error` 或 HTTP 429，另有连接中断；这些查询已跳过或改用其他候选，未将失败请求计为图片。两张后续候选的下载也遇到 429，但按固定本批 10 张的要求未继续重试，且未进入本台账。失败的搜索/下载没有产生虚构来源记录。
