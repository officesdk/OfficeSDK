# 错误码与宿主接入

本页汇总 Writer、Slide、Sheet 三个编辑器的页面接口会抛出的错误，以及宿主应用（Host）接入 JS API 时要遵守的约定。完整的创建、打开与保存流程见[打开、编辑、保存](../../guide/open-edit-save.md)。

## 接入要点 {#host}

1. **用编辑模式创建，先注册 `change` 再 `start()`。** 修改经编辑器的 `change` 事件交给 runtime 合并保存，和界面编辑相同；`start()` 之前没有注册监听时，之后的变化交付会失败（`transfer-fault`）。
2. **`start()` 完成后再取 `editor.api`。** 之前访问会抛出 `invalid-state`。
3. **按 `editor.suite` 区分接口。** `editor.api` 的成员随编辑器类型不同，判断 `editor.suite` 后 TypeScript 会收窄到对应接口。
4. **页面销毁后接口全部失效。** `editor.destroy()` 之后，已经取出的接口对象再调用会抛出 `disposed`；Slide 的 `getJsApi().isDisposed()`、Writer 的 `isDisposed()` 可以先查询。
5. **只读页面不要写入。** 只读页面不产生 `change`，写入不会交给 runtime，也不会被保存；各编辑器的表现见下表。
6. **保存由 Host 发起。** JS API 不提供保存与关闭；用户或 Host 决定保存时，Host 经 runtime 的 `save` 写回文件。
7. **回滚：** Slide 可以沿编辑器自己的历史撤销（`editorInternals()`）；Writer 可以开启修订（`changeTrackingMode`），让用户逐条接受或拒绝；Sheet 没有开放编辑历史。

```ts
import { createOfflineEditor } from "@officesdk/officesdk-core-editor";

const page = await createOfflineEditor({
  container,
  suite: "sheet",
  mode: "edit",
  content: opened.content,
  user: { uid: "u-1", name: "Alice" },
  language: "zh-CN",
  direction: "ltr",
  resources,
  fontProvider,
});
// 先注册 change，再 start()。
page.on("change", (change) => {
  // 必须同步入队，不能返回 Promise
  host.queue({ documentId: opened.documentId, body: change.body, format: change.format });
});
await page.start();
if (page.suite === "sheet") {
  console.log(page.api.sheet.activeSheet.name);
}
```

### 只读模式下 {#readonly}

| 编辑器 | 只读模式下 |
| --- | --- |
| Writer | `Word.run` 可用于读取；写入不会交给 runtime |
| Slide | `getJsApi()` 可用于读取；`editorInternals()` 的 `undo()`、`redo()` 抛出 `unsupported` |
| Sheet | 读取、`select()`、`getBounding()` 可用；写入成员（成员表里注明「只读页面拒绝」）抛出 `unsupported` |
| PDF | `exportSnapshot()` 可用 |

## 页面接口的错误码 {#codes}

`editor.api` 与它返回的接口对象抛出的错误带 `code`，按它分支，不要比较 `message` 文字：

| `code` | 何时出现 | 怎么处理 |
| --- | --- | --- |
| `invalid-state` | 页面还没就绪（`start()` 未完成）、正在准备，或已经因为变化交付故障而失败 | 等 `start()` 完成后再取 `editor.api`；交付故障后重新创建编辑器 |
| `disposed` | 页面已销毁，接口对象已失效 | 从新的编辑器重新取接口 |
| `unsupported` | Sheet 只读页面写入、Slide 只读页面撤销或重做；该编辑器没有这项能力 | 改用编辑模式，或改用已支持的成员 |
| `invalid-request` | 参数不合法，例如创建参数 `ui` 带了未知字段 | 按类型声明修正参数 |
| `transfer-fault` | 注册 `change` 监听之前就产生了变化，或之前的变化交付出过错（例如 `change` 监听抛出错误，页面已发出 `transferFault` 事件） | 修正 Host 的监听后重新创建编辑器 |
| `edit-incomplete` | 调用 `prepare()` 时，Sheet 单元格里正在输入的内容没有通过校验（例如公式写错），单元格仍在编辑；或刚提交的数组公式没有及时送达 | 页面没有故障，不要重建编辑器：中止这次保存或关闭，保留未保存状态，提示用户改正或按 Esc 放弃输入后再试；输入已提交时稍后再试 |

```ts
try {
  if (editor.suite === "sheet") {
    editor.api.sheet.activeSheet.getCell(0, 0)?.setCellFormula("=1+1");
  }
} catch (error) {
  const code = (error as { code?: string }).code;
  if (code === "unsupported") {
    console.warn("当前是只读页面，不能写入");
  } else if (code === "disposed" || code === "invalid-state") {
    console.warn("编辑器不可用，稍后重试或重新创建");
  } else {
    throw error;
  }
}
```

## Office.js 风格接口的错误 {#officejs}

Writer 的 `Word.run` 与 Slide 的 `PowerPoint.run` 按 Office.js 的约定报告错误：批处理失败时 `run` 返回的 Promise 以 `OfficeExtension.Error` 拒绝，带 `code`、`message` 与 `debugInfo`。

- 调用成员表里标「暂不支持」的成员、或给「只读」成员赋值，会在 `context.sync()` 时失败。
- Sheet 的 `text.get()`（暂不支持）抛出不带 `code` 的普通错误，按失败处理。
- 批处理失败时，失败之前已经 `sync` 过的修改留在文档里；Slide 可以用编辑历史回滚，见[回滚 AI 的修改](../../guide/ai-editing.md#回滚-ai-的修改)。
- 本 SDK 不承诺 `code` 的具体取值；请按「失败」处理，用 `message` 与 `debugInfo` 记录日志。

```ts
if (editor.suite === "presentation") {
  const { PowerPoint } = editor.api.presentation.getJsApi() as { PowerPoint: any };
  try {
    await PowerPoint.run(async (context: any) => {
      context.presentation.slides.getItemAt(0).shapes.addTextBox("Hello", { left: 40, top: 40, width: 200, height: 40 });
      await context.sync();
    });
  } catch (error) {
    const { code, message, debugInfo } = error as { code?: string; message?: string; debugInfo?: unknown };
    console.warn("批处理失败", code, message, debugInfo);
  }
}
```

## 编辑器报告的错误 {#editor-errors}

| 编辑器 | 入口 | 说明 |
| --- | --- | --- |
| Writer | 创建参数 `onSdkError(error)` | `error` 带 `code`、`severity`（`info` / `warning` / `error` / `fatal`）、`retriable`、`message`；见 [Writer 编辑器配置](../../editors/writer.md) |
| Sheet | `editor.api.sheet.eventSubscription.addErrorListener(listener)` | `listener` 收到 `{ code, message? }`；`code` 是编辑器内部的错误标识，不是稳定的枚举，请用于记录日志，不要据此分支 |
| 全部 | 页面状态 `transferFault` | 变化交付出错，见[公共配置项](../../editors/index.md) |

## 宏（VBA） {#macros}

从 `.docm`、`.dotm`、`.xlsm`、`.xltm`、`.pptm`、`.potm`、`.ppsm` 打开的文档里没有宏：runtime 打开时已经移除了其中的 VBA，编辑器里看不到宏，JS API 也读写不到 VBA。保存、另存后的文件同样不含宏。

宿主在 runtime 的 `open`、`import` 成功响应里看到 `warnings` 中 `code` 为 `macros-removed` 的项时，应把它的 `hint` 告诉用户（例如显示一条提示），并建议另存为 `.docx`、`.xlsx`、`.pptx`。这不是错误，文档已经正常打开，照常创建编辑器即可。`.dot`、`.xlt`（以及 `.doc`、`.xls`）里的宏同样不保留，但不会有这条提示。详见 runtime 接口的[OOXML 模板与启用宏的格式](../runtime.md#ooxml-variants)。

## 相关页面

- [JS API 参考总览](./index.md)
- [用 JS API 修改文档](../../guide/ai-editing.md)
- [打开、编辑、保存](../../guide/open-edit-save.md)
