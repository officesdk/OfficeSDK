/**
 * Accepts an opaque working-content envelope.
 * A directory path, cache path, or revision field is rejected before the page can store it.
 */
export declare function acceptControlledContent(input: unknown): ControlledWorkingContent;

declare interface AdminFontCatalogResponse {
    readonly schemaVersion: 'font-catalog-v1';
    readonly catalogVersion: string;
    readonly generatedAt: string;
    readonly fonts: readonly AdminFontFace[];
}

declare type AdminFontFace = FontFaceBase<AdminFontResourceRef>;

/**
 * 管理后台资源引用，在 Writer 可见字段上增加传输地址。
 */
declare interface AdminFontResourceRef extends FontResourceRef {
    /** 后台资源接口、CDN 或对象存储地址。uri 不能作为缓存身份。 */
    readonly uri: string;
}

export declare interface AssetPreparation {
    document: Document;
    baseUrl: string;
    catalog: ResourceCatalog;
    suite: SuiteKind;
    language: string;
    direction: "ltr" | "rtl";
    runtimeScripts: readonly string[];
    sharedLocaleScripts: readonly string[];
    componentScripts?: readonly string[];
    componentStyles?: readonly string[];
    selectLanguage(language: string): void | Promise<void>;
    verifySuiteEntry(): void | Promise<void>;
    signal?: AbortSignal;
    timeoutMs?: number;
}

declare interface BookmarkItem {
    name: string | null;
    kind: string;
    status: string;
}

export declare interface BookmarkListResult {
    status: string;
    items: readonly BookmarkItem[];
    total: number;
}

/** One cell of Excel's `Range.valuesAsJson`. */
declare interface CellValueJson {
    type: "String" | "Double" | "Boolean" | "Error" | "Empty";
    basicType: "String" | "Double" | "Boolean" | "Error" | "Empty";
    basicValue: string | number | boolean;
    errorType?: string;
}

export declare type ChangesetOrigin = "edit" | "suite-prepare";

export declare class ContentHandoffError extends Error {
    constructor(message: string);
}

export declare interface ControlledWorkingContent {
    documentHandle: string;
    suite: SuiteKind;
    content: unknown;
    /** document and presentation: BOS revision of the page's next changeset, continuing Kit's unsaved log. */
    nextChangeSetRevision?: number;
}

/** 在编辑器所在页面中弹出浏览器文件选择框，也可供宿主单独使用。 */
export declare function createBrowserAttachmentPicker(document: Document): OfflineRawAttachmentPicker;

/** Builds the SDK services on top of the Host page port; Kit applies the rules and checks passwords. */
export declare function createEditRestrictionServices(port: OfflineEditRestrictionPort): OfflineEditRestrictionServices;

/** 创建后先注册变化监听，再启动套件。 */
export declare function createOfflineEditor(options: OfflineEditorOptions): Promise<OfflineEditor>;

export declare function createPageMount(input: unknown): PageMount;

export declare const EDITOR_CAPABILITIES: {
    readonly fileMetadata: true;
    /**
     * Writer 编辑器句柄有 `updateFileMetadata({ name?, createdAt?, updatedAt?, size? })`：宿主保存、另存后整份替换文件信息，
     * Writer「文档信息」下次打开即显示新值，不重建编辑器。Sheet 等其他套件的句柄没有该方法。
     */
    readonly fileMetadataUpdate: true;
    readonly writerClipboard: true;
    readonly writerClipboardLocalImage: true;
    readonly writerAssetCopy: true;
    /** Sheet 跨文档粘贴图片经 `attachment.store.copy` 复制资源；宿主据此决定是否给 Sheet 的 store 提供 `copy`。 */
    readonly sheetAssetCopy: true;
    readonly writerImageFormats: true;
    readonly writerClipboardStaging: true;
    readonly writerViewPreferences: true;
    /** Writer 接受 `memberDirectory`（限制编辑「指定成员」的成员目录）；宿主据此判断能否传入。 */
    readonly writerMemberDirectory: true;
    /** Writer 接受 `fileCreator`（文档记录的创建者，限制编辑入口只对创建者可用）；宿主据此判断能否传入。 */
    readonly writerFileCreator: true;
    /**
     * Writer 接受 `docxPackage`（宿主的 DOCX → MOW 转换端口，装成 Writer SDK 的 `jsApi.word2mowAdapter`）；宿主据此且 Kit
     * 声明 docxPackage 时才传。依赖 Writer 的 `jsApi.word2mowAdapter`；锁回还没有它的 Writer 时必须改为 false。
     */
    readonly writerDocxPackage: true;
    readonly undoRedo: true;
    readonly hostUndoRedo: true;
    /** Presentation 编辑接受 `user`（批注作者），传了才开放「审阅 > 批注」；宿主据此判断能否传入。 */
    readonly presentationComment: true;
    /**
     * Presentation 接受 `slidePackage`（宿主的 pptx 导出、导入端口，装成 Presentation SDK 的 `jsApi.slidePackage`）；宿主据此且
     * Kit 声明 slidePackage 时才传。依赖 Presentation 的 `jsApi.slidePackage`；锁回还没有它的版本时必须改为 false。
     */
    readonly presentationSlidePackage: true;
};

export declare const EDITOR_PACKAGE_STATUS: {
    readonly role: "webview-integration";
    readonly sdk: "writer-sheet-presentation-edit";
    readonly canEdit: true;
    readonly canSave: false;
};

declare interface EditorFontFace {
    /**
     * 字体的名称，用于在用户界面上显示的名称
     */
    name: string;
    /**
     * 字体族
     */
    family: string;
    /**
     * 用于加载字体的 URL
     */
    url?: string;
    /**
     * 是否为受版权保护的字体，如果是在用户界面上会有所标识。
     */
    isCopyrightProtected: boolean;
    /**
     * 字体元数据
     */
    meta: EditorFontMeta;
}

/**
 * 字体元数据
 */
declare interface EditorFontMeta {
    head: {
        unitsPerEm: number;
    };
    hhea: {
        ascender: number;
        descender: number;
        lineGap: number;
    };
    vhea?: {
        ascender: number;
        descender: number;
        lineGap: number;
    };
    os2: {
        usWeightClass?: number;
        usWidthClass?: number;
        italic?: boolean;
        isSymbol?: boolean;
        ulCodePageRange: [number, number];
    };
    /**
     * opentype中没有强制要求必须有en条目，只能确定name下的value的类型是对象
     */
    name: {
        preferredFamily?: Record<string, string>;
        preferredSubfamily?: Record<string, string>;
        fontFamily?: Record<string, string>;
        fontSubfamily?: Record<string, string>;
        fullName?: Record<string, string>;
        postScriptName?: Record<string, string>;
    };
}

/**
 * 字体列表
 */
declare interface EditorFontsList {
    /**
     * 返回解析为字体的列表的 Promise。
     */
    getAll: () => Promise<EditorFontFace[]>;
}

declare interface EditorFontsOptions {
    /**
     * 服务器字体列表，用于获取服务器端配置的字体列表，
     * 并提供可用于字体的加载 URL 和字体元数据。
     */
    list?: EditorFontsList;
    /**
     * 字体列表中隐藏不可用的字体，包含外部传入的以及各套件内置的字体
     * 不可用的定义：非本地已安装且不支持下载
     */
    hideUnavailableFonts?: boolean;
    /**
     * 字体下载监听器注册函数，当字体状态发生变化时调用提供的回调函数。
     * 回调函数暂时没有参数，后续可以根据需要添加参数，例如提供变化的字体信息等。
     * @param listener
     * @returns
     */
    registerFontLoadListener?: (listener: (options: FontLoadListenerOptions) => void) => void;
    /**
     * 下载字体的函数，接受字体族名称和一个可选的配置对象作为参数。
     * 配置对象可以包含以下回调函数：
     * - onProgress: 在下载过程中调用，提供下载进度（0 到 1 之间的数字）。
     * - onComplete: 在下载完成时调用。
     * - onError: 在下载过程中发生错误时调用，提供错误对象。
     * @param fontFamily
     * @param option
     * @returns
     */
    download?: (fontFamily: string, option?: {
        onProgress?: (progress: number) => void;
        onComplete?: () => void;
        onError?: (error: Error) => void;
    }) => void;
}

/** 撤销、重做当前是否可用（已叠加页面把关）。 */
export declare interface EditorUndoRedoState {
    readonly canUndo: boolean;
    readonly canRedo: boolean;
}

export declare function exportChart(): never;

declare type FileIntent = "save" | "saveAs" | "export" | "close" | "retry";

/**
 * 证明 fontFile 与 metrics 属于同一字体面和生成上下文。
 */
declare interface FontBindingCertificate {
    /** 必须等于 resources.fontFile.hash。 */
    readonly fontHash: FontContentHash;
    /** 必须等于 resources.metrics.hash。 */
    readonly metricsHash: FontContentHash;
    /** 必须等于 fontFace.faceIndex。 */
    readonly faceIndex: number;
    /** 规范化后的可变字体轴。 */
    readonly variationAxes: readonly (readonly [axis: string, value: number])[];
    /** 生成 metrics 的工具链版本。 */
    readonly generatorVersion: string;
}

/**
 * 字体服务领域类型与 FontService 公共接口。
 * 产品宿主创建 FontService 实例；本模块只定义契约。
 */
declare type FontContentHash = `sha256:${string}`;

declare type FontCoverageFormat = 'writer-font-coverage-v1';

declare interface FontFaceBase<ResourceRefT extends FontResourceRef> {
    /** 跨 catalog version 稳定的字体面身份。 */
    readonly fontId: string;
    /** canonical family。候选解析和 alias 去重以它为准。 */
    readonly family: string;
    /** 不产生新的字体面身份，只用于名称匹配。 */
    readonly aliases?: readonly string[];
    /** 只用于 UI 展示。 */
    readonly displayNames?: Readonly<Record<string, string>>;
    /** 当前 Writer 支持的排版兼容 profile。 */
    readonly layoutProfile: FontLayoutProfile;
    readonly fontFace: {
        readonly weight: number;
        readonly style: FontFaceStyle;
        /** 是否为符号字体，由字体元数据确定；省略表示未知。 */
        readonly isSymbol?: boolean;
        readonly stretchPercent: number;
        /** TTC/OTC 字体集合中的面索引；单面字体通常为 0。 */
        readonly faceIndex: number;
        /** 可变字体轴；省略表示字体默认值。 */
        readonly variationAxes?: Readonly<Record<string, number>>;
        readonly typographicFamily?: string;
        readonly typographicSubfamily?: string;
        readonly postScriptName?: string;
        readonly fullName?: string;
    };
    readonly resources: {
        readonly fontFile: ResourceRefT;
        readonly metrics: ResourceRefT;
        readonly coverage: ResourceRefT;
        readonly math?: ResourceRefT;
    };
    readonly binding: FontBindingCertificate;
    readonly meta?: FontFaceMeta;
}

declare interface FontFaceMeta {
    /** 是否受商业授权控制。 */
    readonly commercial?: boolean;
    /** 是否允许出现在字体选择菜单。 */
    readonly selectable?: boolean;
    /** 是否只能作为 fallback，不作为用户可选主字体。 */
    readonly fallbackOnly?: boolean;
    /** 产品或后台的授权记录。 */
    readonly licenseId?: string;
}

declare type FontFaceStyle = 'normal' | 'italic' | 'oblique';

declare interface FontFallbackConfig {
    readonly fallbackFamilies: {
        readonly latin?: readonly string[];
        readonly cjk?: readonly string[];
        readonly complex?: readonly string[];
        readonly emoji?: readonly string[];
        readonly symbol?: readonly string[];
        /** catalog 中受保护的远端终端族。 */
        readonly lastResort: string;
    };
    readonly familyMappings?: readonly FontFamilyMapping[];
    readonly specialFallbackStrategies?: readonly FontSpecialFallbackStrategy[];
}

declare interface FontFamilyMapping {
    readonly requested: readonly string[];
    readonly candidates: readonly string[];
    readonly scriptHints?: readonly FontScriptHint[];
}

declare type FontFileFormat = 'woff' | 'woff2' | 'ttf' | 'otf' | 'ttc' | 'otc';

declare type FontLayoutProfile = 'word-compatible-v1';

/**
 * 字体下载事件类型
 */
declare enum FontLoadEventType {
    DownloadStart = "downloadStart",
    DownloadProgress = "downloadProgress",
    DownloadComplete = "downloadComplete",
    DownloadError = "downloadError"
}

/**
 * 字体下载事件监听器参数，根据事件类型提供不同的属性
 */
declare type FontLoadListenerOptions = {
    type: FontLoadEventType.DownloadStart;
    id: string;
} | {
    type: FontLoadEventType.DownloadComplete;
    id: string;
} | {
    type: FontLoadEventType.DownloadProgress;
    id: string;
    progress: number;
} | {
    type: FontLoadEventType.DownloadError;
    id: string;
    error: Error;
};

declare type FontMathFormat = 'opentype-math-v1';

declare type FontMetricsFormat = 'writer-font-layout-v1';

declare type FontResourceFormat = FontFileFormat | FontMetricsFormat | FontCoverageFormat | FontMathFormat;

/**
 * Writer 可见的资源引用。不含 uri；缓存与完整性以 hash 为准。
 */
declare interface FontResourceRef {
    /** FontService 内部识别资源的稳定身份。 */
    readonly resourceId: string;
    /** 内容身份。 */
    readonly hash: FontContentHash;
    /** 资源编码格式。 */
    readonly format: FontResourceFormat;
    /** 可选字节长度，供宿主做预算和传输保护。 */
    readonly byteLength?: number;
}

declare type FontScriptHint = 'latin' | 'cjk' | 'complex' | 'emoji' | 'symbol';

declare interface FontSpecialFallbackStrategy {
    readonly sources: readonly string[];
    readonly replacements: readonly string[];
    /** 可选预取提示，不决定特殊层准入。 */
    readonly downloadTarget?: string;
}

declare interface GetFontCatalogOptions {
    readonly signal?: AbortSignal;
}

/** 返回本页面包的 release core（深度冻结；与包内 `dist/release.json` 同内容）。 */
export declare function getReleaseInfo(): Readonly<ReleaseCore>;

/**
 * 查询 Writer 图片格式：生效集合、Writer 可插入、Kit 能写进 docx，以及未开放的格式缺在哪层。
 * 产品写 `imageFormats` 配置前可先调用；传入配置时按同一规则校验并给出生效结果。
 */
export declare function getSupportedImageFormats(options: {
    suite: "document";
    resources: OfflineEditorResources;
    imageFormats?: OfflineWriterImageFormatsOption;
}): Promise<OfflineWriterImageFormatsReport>;

/** 只交给 Host；返回不代表 Kit 已接纳或保存变化。 */
export declare interface HostBridge {
    forwardChangeset(changeset: OutboundChangeset): void;
}

/**
 * Kit 能正确写进 docx 并读回的图片格式，值为写入 Kit 媒体时用的文件后缀。
 * 依据：docx 由转换库 word2mow 写出（kit-runtime 只按 image/<名> 存字节），图片部件的内容类型由 poi-docx
 * 按后缀决定，只认 emf wmf pict jpeg png gif svg tiff eps bmp wdp wpg；读回时 word2mow 同一张表之外的内容类型
 * 直接报错。2026-11-27 demo 实测：webp 保存报 convert-failed；后缀写成 jpg、tif 时保存同样 convert-failed，
 * 写成 jpeg、tiff 正常，所以后缀必须用这里的规范值，不能沿用文件名。
 * svg、emf、wmf 由 2026-12-02 定稿计划放行（emf、wmf 由 Writer 的 JS 转码器显示，svg 由 Writer 生成 PNG 后备图），
 * 尚未导出后用 Word 实测，实测有问题再收回去。
 * 离线环境下 Writer 支持、但 Kit 端到端做不对的格式不列在这里，原因见 `KIT_IMAGE_FORMAT_LIMITS`。
 */
export declare const KIT_DOCX_IMAGE_FORMATS: Readonly<Record<string, string>>;

/**
 * Writer 能插入、但离线 Kit 做不到的格式及原因（2026-11-27 实测）。修好一项就移到 `KIT_DOCX_IMAGE_FORMATS`。
 * 未列出的格式按「Kit 不能把该格式写进 docx」报告。
 */
export declare const KIT_IMAGE_FORMAT_LIMITS: Readonly<Record<string, string>>;

declare type MaybePromise<T> = T | Promise<T>;

/** 套件交给附件回调的附件信息；`name` 是文档中的原始文件名，可能缺失。 */
export declare interface OfflineAttachmentInfo {
    name?: string;
}

export declare interface OfflineAttachmentPicker {
    open(options: OfflineFilePickerOptions): Promise<OfflinePickedFile[]>;
}

export declare interface OfflineClipboardContent {
    text?: string;
    html?: string;
    rtf?: string;
    /** Host bitmap bytes (screenshots, "Copy Image"): an image/png representation, not a file. */
    png?: Uint8Array;
    files?: readonly OfflineClipboardFile[];
}

export declare interface OfflineClipboardFile {
    name: string;
    type: string;
    data?: Uint8Array;
}

/** 一次粘贴里一个资源引用的解析结果；`resolved` 为 null 时页面按字节或降级处理。 */
export declare interface OfflineClipboardResolution {
    reference: string;
    resolved: string | null;
}

/**
 * 宿主提供的剪贴板暂存区通道：`call` 把 op 与字段原样转给 Kit 并返回 Kit 的响应；`kitRootId` 是 Kit ready 的数据根标识。
 * 宿主只在页面包声明 `EDITOR_CAPABILITIES.writerClipboardStaging` 且 Kit 声明 clipboardStaging 时传。暂存与解析的发起与顺序都在页面包。
 */
export declare interface OfflineClipboardStagingHost {
    call(op: OfflineClipboardStagingOp, fields: Record<string, unknown>): Promise<unknown>;
    readonly kitRootId: string;
}

/** 页面包经宿主发给 Kit 的剪贴板暂存请求（宿主原样转发）。 */
export declare type OfflineClipboardStagingOp = "stage-clipboard" | "resolve-clipboard-resources";

declare interface OfflineContentResources {
    baseUrl: string;
    resolveReadUrl(resourceRef: string): string;
}
export { OfflineContentResources }
export { OfflineContentResources as OfflineWriterContentResources }

export declare interface OfflineDiagramApi {
    /** The page's current document as .modiagram bytes, for comparison with the snapshot Kit composed. */
    exportSnapshot(): Promise<ArrayBuffer>;
    /** Undoes one step like the ribbon button; refused while the page cannot edit. */
    undo(): Promise<void>;
    /** Redoes one step; same rules as undo. */
    redo(): Promise<void>;
    /** Whether undo and redo are available in the editor (the SDK's own state, without the page's checks). */
    getUndoRedoState(): OfflineDiagramUndoRedoState;
    /** Called when undo or redo availability changes. Returns the function that removes the listener. */
    addUndoRedoStateChangedListener(listener: (state: OfflineDiagramUndoRedoState) => void): () => void;
    /**
     * Exports the current document without changing it; also works in read-only mode.
     * drawio and xmind cover every canvas, vsdx and bpmn the current one. bpmn needs BPMN shapes on the current canvas
     * and xmind a mind map or org chart; otherwise it fails with code `unsupported` and a message for the user.
     */
    exportAs(format: OfflineDiagramExportFormat, options?: OfflineDiagramExportOptions): Promise<OfflineDiagramExportResult>;
}

declare interface OfflineDiagramBaseOptions extends OfflineEditorBaseOptions {
    suite: "diagram";
    /** Diagram changesets are whole snapshots; there is no revision to continue. */
    nextChangeSetRevision?: never;
    productFontCatalog?: never;
    user?: never;
    link?: never;
    help?: never;
    viewPreferences?: never;
    onSdkError?: never;
}

/** 功能区「导出」能产出的格式。 */
export declare type OfflineDiagramExportFormat = "svg" | "png" | "jpeg" | "pdf" | "drawio" | "vsdx" | "bpmn" | "xmind";

/** 导出参数：只对 svg / png / jpeg / pdf 生效，drawio / vsdx / bpmn / xmind 忽略。 */
export declare interface OfflineDiagramExportOptions {
    /** 只导出选中的图形和连线，默认整个画布。 */
    readonly selection?: boolean;
    /** 位图倍率（png / jpeg），默认 2。 */
    readonly scale?: number;
    /** 背景色；null 为透明（jpeg 用白色）。默认画布背景色。 */
    readonly background?: string | null;
    /** 内容四周留白（像素），默认 20。 */
    readonly padding?: number;
}

export declare interface OfflineDiagramExportResult {
    readonly bytes: ArrayBuffer;
    readonly format: OfflineDiagramExportFormat;
    readonly mimeType: string;
}

/**
 * 绘图。内容是 Kit 的 diagram-v1 信封：.modiagram，或导入的 draw.io / Visio / BPMN / XMind
 * （导入的记录只能另存为 .modiagram）。编辑时每份快照写进 Kit 的 `embedding` 媒体（`attachment.store`）；
 * 功能区「导出」经 `editor.on("export")` 交给 Host 写文件。
 */
export declare type OfflineDiagramOptions = OfflineDiagramBaseOptions & ({
    mode: "readonly";
    attachment?: OfflineEditorAttachment & {
        store?: never;
    };
} | {
    mode: "edit";
    attachment: OfflineEditableAttachment & {
        store: OfflineMediaStore;
    };
});

export declare interface OfflineDiagramUndoRedoState {
    readonly canUndo: boolean;
    readonly canRedo: boolean;
}

export declare interface OfflineEditableAttachment extends OfflineEditorAttachment {
    store?: OfflineMediaStore;
}

export declare type OfflineEditor = OfflineEditorBase & ({
    readonly suite: "document";
    readonly api: {
        readonly writer: OfflineWriterApi;
    };
    /**
     * 保存、另存后告诉 Writer 文件的当前信息（`name`、`createdAt`、`updatedAt`、`size`），整份替换上一次的值；
     * 「文档信息」下次打开即显示新值，不重建编辑器。缺省的字段回落到创建时 `file` 给的值，都没有时显示「—」。
     * 校验同 `file`，不合法时抛 invalid-request 且不改当前值。能力 `EDITOR_CAPABILITIES.fileMetadataUpdate`。
     */
    updateFileMetadata(file: OfflineEditorFileUpdate): void;
} | {
    readonly suite: "sheet";
    readonly api: {
        readonly sheet: OfflineSheetApi;
    };
} | {
    readonly suite: "presentation";
    readonly api: {
        readonly presentation: OfflinePresentationApi;
    };
} | {
    readonly suite: "pdf";
    readonly api: {
        readonly pdf: OfflinePdfApi;
    };
} | {
    readonly suite: "markdown";
    readonly api: {
        readonly markdown: OfflineMarkdownApi;
    };
} | {
    readonly suite: "diagram";
    readonly api: {
        readonly diagram: OfflineDiagramApi;
    };
});

export declare interface OfflineEditorAttachment {
    picker?: OfflineAttachmentPicker;
    preview?: (resourceRef: string, info?: OfflineAttachmentInfo) => void;
    /** 宿主下载附件原文件；当前只有 Writer 消费。未提供时 Writer 走页面链接下载，离线引用下不可用。 */
    download?: (resourceRef: string, info?: OfflineAttachmentInfo) => void;
}

declare interface OfflineEditorBase {
    state(): OfflineEditorState;
    /**
     * 撤销一步（宿主 header 按钮用），与套件自己的撤销按钮、快捷键相同。当前不可撤销时什么也不做并正常完成；
     * 完成只表示请求已交给套件，按钮状态以 `undoRedoStateChange` 为准。
     */
    undo(): Promise<void>;
    /** 重做一步；规则同 undo。 */
    redo(): Promise<void>;
    /**
     * 撤销、重做当前是否可用（Kit 缓存值）。可用 = 套件可撤销/重做 且 页面就绪、可编辑、无交付故障；
     * 保存准备、冻结、失败、只读期间一律不可用。
     */
    getUndoRedoState(): EditorUndoRedoState;
    on(event: "change", listener: (change: OfflineEditorChange) => void): () => void;
    /** 撤销、重做可用状态。注册时同步回调一次当前值，之后只在变化时回调。 */
    on(event: "undoRedoStateChange", listener: (state: EditorUndoRedoState) => void): () => void;
    /**
     * 套件功能区「导出」的文件（当前只有绘图会触发），由 Host 写盘（如弹出另存为对话框）。只能注册一个监听；
     * 返回的 Promise 拒绝时功能区提示导出失败。没有注册监听时导出失败，页面不会自行下载。
     */
    on(event: "export", listener: (file: OfflineEditorExportedFile) => void | Promise<void>): () => void;
    on(event: PageEventName, listener: (state: OfflineEditorState) => void): () => void;
    start(): Promise<void>;
    prepare(): Promise<void>;
    request(input: OfflineEditorRequest): Promise<OfflineEditorState | Exclude<PageMethodResult, PageState>>;
    destroy(): Promise<void>;
}

declare interface OfflineEditorBaseOptions {
    container: HTMLElement;
    suite: "document" | "sheet" | "presentation" | "pdf" | "markdown" | "diagram";
    content: unknown;
    file?: OfflineEditorFile;
    language: string;
    direction: "ltr";
    resources: OfflineEditorResources;
    assets?: OfflineContentResources;
    fontProvider: OfflineFontProvider;
    /**
     * 撤销、重做由宿主提供（如窗口顶部的按钮，接 `editor.undo()`/`editor.redo()`）：Kit 隐藏套件工具栏
     * （PDF 为功能区）上的撤销、重做按钮，右键菜单与快捷键照常可用。各套件怎么隐藏由 Kit 负责，宿主不需要知道
     * 套件工具栏的配置结构。宿主在 `EDITOR_CAPABILITIES.hostUndoRedo` 为真时才传。
     */
    hostUndoRedo?: boolean;
}

export declare type OfflineEditorChange = Omit<OutboundChangeset, "documentHandle" | "suite">;

/** What the page hands the host for the public `export` event. */
export declare interface OfflineEditorExportedFile {
    readonly bytes: ArrayBuffer;
    /** Suggested file name with extension (the current canvas name). */
    readonly name: string;
    readonly format: OfflineDiagramExportFormat;
    readonly mimeType: string;
}

export declare interface OfflineEditorFile extends OfflineFileMetadata {
    id?: string;
    name?: string;
}

/** Writer 句柄 `updateFileMetadata` 的参数：保存、另存后文件的展示名与文件事实，校验规则同 `file`。 */
export declare type OfflineEditorFileUpdate = Omit<OfflineEditorFile, "id">;

export declare type OfflineEditorOptions = OfflineWriterOptions | OfflineSheetOptions | OfflinePresentationOptions | OfflinePdfOptions | OfflineMarkdownOptions | OfflineDiagramOptions;

export declare type OfflineEditorRequest = Omit<PageRequest, "viewId" | "documentHandle" | "instanceId">;

export declare interface OfflineEditorResources {
    baseUrl: string;
    catalog: ResourceCatalog;
    runtimeScripts?: readonly string[];
    sharedLocaleScripts?: readonly string[];
    sharedLocaleNamespaces?: readonly string[];
    signal?: AbortSignal;
    timeoutMs?: number;
}

export declare type OfflineEditorState = Omit<PageState, "viewId" | "documentHandle" | "instanceId">;

declare type OfflineEditRestrictionFailure = {
    readonly kind: "failed";
    readonly code: string;
    readonly retryable: boolean;
};

/** Result kinds of the Writer SDK password-mutation service. */
export declare type OfflineEditRestrictionPasswordResult = {
    readonly kind: "success" | "password-already-set" | "password-not-set" | "password-incorrect" | "result-unknown" | "unavailable" | "aborted";
} | OfflineEditRestrictionFailure;

/** What a Host page exposes for edit restriction (the reference Host's `DemoHost` methods). */
export declare interface OfflineEditRestrictionPort {
    restrictionRules(request: unknown): Promise<OfflineEditRestrictionRulesResult>;
    restrictionPassword(input: {
        action: "set";
        newPassword: string;
    } | {
        action: "change";
        currentPassword: string;
        newPassword: string;
    } | {
        action: "remove";
        currentPassword?: string;
    }): Promise<OfflineEditRestrictionPasswordResult>;
    restrictionVerify(currentPassword: string): Promise<OfflineEditRestrictionVerifyResult>;
}

/** Either service's result. */
export declare type OfflineEditRestrictionResult = OfflineEditRestrictionRulesResult | OfflineEditRestrictionPasswordResult;

/** Result kinds of the Writer SDK rules service. */
export declare type OfflineEditRestrictionRulesResult = {
    readonly kind: "success" | "password-required" | "password-incorrect" | "result-unknown" | "unavailable" | "aborted";
} | OfflineEditRestrictionFailure;

/** The three services the Writer SDK `editRestriction` option takes. */
export declare interface OfflineEditRestrictionServices {
    readonly rules: {
        save(request: unknown, signal: AbortSignal): Promise<OfflineEditRestrictionRulesResult>;
    };
    readonly passwordMutation: {
        setPassword(newPassword: string, signal: AbortSignal): Promise<OfflineEditRestrictionPasswordResult>;
        changePassword(currentPassword: string, newPassword: string, signal: AbortSignal): Promise<OfflineEditRestrictionPasswordResult>;
        removePassword(currentPassword: string | undefined, signal: AbortSignal): Promise<OfflineEditRestrictionPasswordResult>;
    };
    readonly passwordVerification: {
        verify(currentPassword: string, signal: AbortSignal): Promise<OfflineEditRestrictionVerifyResult>;
    };
}

/** Result kinds shared with the Writer SDK password-verification service. */
export declare type OfflineEditRestrictionVerifyResult = {
    readonly kind: "verified" | "incorrect" | "not-set" | "unavailable" | "aborted";
} | {
    readonly kind: "failed";
    readonly code: string;
    readonly retryable: boolean;
};

/**
 * 本页面包支持的可选宿主能力。宿主按它决定是否传对应选项：旧版本页面包没有这个导出，传了未知选项会被拒绝。
 * - writerClipboard：Writer 的 `clipboard`（`read`、`loadRemoteImage`）创建选项。
 * - writerClipboardLocalImage：Writer 的 `clipboard.loadLocalImage`（读剪贴板 HTML 里 `file:` 本地图片，WPS mac 复制图片）。
 *   0.3.0-rc.22 及更早的页面包只有 writerClipboard，会把 `loadLocalImage` 当未知键拒绝，宿主须按本项单独判断。
 * - writerAssetCopy：Writer 的 `attachment.store.copy`（跨文档粘贴复制资源）。
 * - sheetAssetCopy：Sheet 的 `attachment.store.copy`（跨文档粘贴浮动图片时复制资源；旧页面包收下 `copy` 但不调用）。
 * - writerImageFormats：Writer 的 `imageFormats` 创建选项与 `getSupportedImageFormats` 查询。
 * - writerClipboardStaging：Writer 的 `clipboardStaging` 创建选项（宿主转发通道 `call` 与 Kit 的 `kitRootId`；
 *   剪贴板暂存与解析由页面包发起）。
 * - writerViewPreferences：Writer 的 `viewPreferences`（宿主保存的「显示书签」偏好）。
 * - writerDocxPackage：Writer 接受 `docxPackage`（宿主的 DOCX → MOW 转换端口 `importDocx`，打开 insertOoxml、
 *   insertFileFromBase64 与 retrieveStylesFromBase64）；依赖 Writer 的 `jsApi.word2mowAdapter`，旧页面包会把它当未知键拒绝。
 * - undoRedo：四个套件都有 `editor.undo()`、`editor.redo()`、`editor.getUndoRedoState()` 与
 *   `on("undoRedoStateChange")`（经页面把关）；`editor.api.<suite>` 也透出套件自己的撤销、重做接口（同样经页面把关）。
 * - hostUndoRedo：四个套件接受 `hostUndoRedo` 创建选项：撤销、重做由宿主提供，Kit 隐藏套件工具栏（PDF 为功能区）上的
 *   同名按钮，右键菜单与快捷键照常可用。按套件落实由 Kit 负责，宿主不传套件工具栏配置；锁定的套件 SDK 不能把撤销、重做
 *   交给宿主时（如 PDF 0.3.0）不隐藏它自己的按钮，宿主按钮对该套件保持不可用；当前四个套件都支持。
 *   取代 0.3.0-rc.23～rc.25 的 `toolbarOption`（`toolbar` / `menu` 原样透传，已移除）。
 * - presentationComment：Presentation 编辑接受 `user`（本地用户，批注作者），传了才把批注面板交给 SDK、开放「审阅 > 批注」；
 *   旧页面包会把 `user` 当未知键拒绝。
 * - presentationSlidePackage：Presentation 接受 `slidePackage`（宿主的 pptx 转换端口 `exportPptx` / `importPptx`），
 *   依赖 Presentation 的 `jsApi.slidePackage`，旧页面包会把它当未知键拒绝。
 */
/**
 * 宿主读到的文件事实：Kit 的 `open`、`import` 与 `content` 响应里的 `file`，
 * 创建时间与更新时间为毫秒级 Unix 时间戳，大小为字节。Writer 与 Sheet 的文件信息弹窗显示这些值，缺失时显示「—」。
 */
export declare interface OfflineFileMetadata {
    createdAt?: number;
    updatedAt?: number;
    size?: number;
}

export declare interface OfflineFilePickerOptions {
    mimeTypes?: string[];
    maxSize?: number;
    extensions?: string[];
    multiple?: boolean;
    directory?: boolean;
    accept?: string;
}

export declare interface OfflineFontProvider {
    getSystemCatalog(options?: GetFontCatalogOptions): Promise<OfflineSystemFontCatalogResult>;
    readResource(resourceId: string, options?: GetFontCatalogOptions): Promise<Uint8Array>;
}

declare interface OfflineLocalPickedFile {
    name: string;
    url: string;
}

export declare interface OfflineMarkdownApi {
    /** The page's current text (LF), for comparison with the text Kit composed. */
    exportSnapshot(): Promise<string>;
    /** Undoes one step like the ribbon button; refused while the page cannot edit. */
    undo(): Promise<void>;
    /** Redoes one step; same rules as undo. */
    redo(): Promise<void>;
    /** Whether undo and redo are available in the editor (the SDK's own state, without the page's checks). */
    getUndoRedoState(): OfflineMarkdownUndoRedoState;
    /** Called when undo or redo availability changes. Returns the function that removes the listener. */
    addUndoRedoStateChangedListener(listener: (state: OfflineMarkdownUndoRedoState) => void): () => void;
    /**
     * Exports the current document without changing it; also works in read-only mode.
     * `md` is one self-contained file (UTF-8, LF, no BOM): every Kit image is inlined as a `data:` URL. It fails
     * with `invalid-state` if an image cannot be read. To write the file back in its original encoding with the
     * images in `<name>.assets/`, use Kit's export instead.
     * `png` / `jpeg` render the whole document; a document too long for one image fails with code `unsupported`.
     */
    exportAs(format: OfflineMarkdownExportFormat, options?: OfflineMarkdownExportOptions): Promise<OfflineMarkdownExportResult>;
}

declare interface OfflineMarkdownBaseOptions extends OfflineEditorBaseOptions {
    suite: "markdown";
    /** Markdown changesets are whole texts; there is no revision to continue. */
    nextChangeSetRevision?: never;
    productFontCatalog?: never;
    user?: never;
    link?: never;
    help?: never;
    viewPreferences?: never;
    onSdkError?: never;
}

/** What `exportAs` can produce. PDF is not offered: hosts print the page themselves. */
export declare type OfflineMarkdownExportFormat = "md" | "png" | "jpeg";

/** Image export options: used by png / jpeg, ignored by md. */
export declare interface OfflineMarkdownExportOptions {
    /** Pixel ratio; defaults to the screen's (at least 2) and is lowered for very long documents (see `downscaled`). */
    readonly scale?: number;
    /** Image width in CSS pixels, padding included; default 840. */
    readonly width?: number;
    /** Margin around the content in CSS pixels; default 40. */
    readonly padding?: number;
    /** JPEG quality 0–1; default 0.92. */
    readonly quality?: number;
}

export declare interface OfflineMarkdownExportResult {
    readonly bytes: ArrayBuffer;
    readonly format: OfflineMarkdownExportFormat;
    readonly mimeType: string;
    /** png / jpeg only: pixel size, the scale used, and whether it is below the one requested. */
    readonly image?: {
        readonly width: number;
        readonly height: number;
        readonly scale: number;
        readonly downscaled: boolean;
    };
}

/**
 * Markdown。图片统一由 Kit 管：编辑时插图写进 Kit 的 `image` 媒体（`attachment.store`），显示经
 * `assets` 的受控读取；远程图片与 Kit 没能收进来的相对路径显示占位图，页面不联网也不读本地文件。
 */
export declare type OfflineMarkdownOptions = OfflineMarkdownBaseOptions & ({
    mode: "readonly";
    attachment?: OfflineEditorAttachment & {
        store?: never;
    };
} | {
    mode: "edit";
    attachment: OfflineEditableAttachment & {
        store: OfflineMediaStore;
    };
});

export declare interface OfflineMarkdownUndoRedoState {
    readonly canUndo: boolean;
    readonly canRedo: boolean;
}

declare interface OfflineMediaStore {
    /**
     * Writes `file` into the open document. `extension` and `kind` are decided by the page package
     * (see media-target.ts); the Host stores the bytes under them without a format rule of its own.
     */
    store(input: OfflineMediaTarget & {
        bucket: "images" | "attachments";
        name: string;
        mime: string;
        file: File;
        signal: AbortSignal;
    }): Promise<{
        resourceRef: string;
    }>;
    cancel(resourceRef: string): Promise<void>;
    copy?(source: {
        documentId: string;
        resourceRef: string;
        kind: "image" | "embedding";
    }): Promise<{
        resourceRef: string;
    }>;
}
export { OfflineMediaStore }
export { OfflineMediaStore as OfflineWriterMediaStore }

/**
 * Where a resource the page hands to the Host is stored: the file extension and the Kit media kind.
 * The page package decides it per suite (the document model owns which formats it keeps; Writer's target is
 * built from its format table, see suites/writer/image-formats.ts); the Host
 * writes the bytes under it and adds no format rule of its own. Sheet resources carry no kind.
 */
export declare interface OfflineMediaTarget {
    extension: string;
    kind?: "image" | "embedding" | "media" | "embeddings";
}

/** 宿主给出的一个成员。`id` 是云端账号的数字 ID，与限制编辑规则里的 `userIds` 同一口径。 */
export declare interface OfflineMember {
    readonly id: number;
    readonly name: string;
    readonly avatar?: string;
    readonly email?: string;
}

/** 宿主给出的一个部门。 */
export declare interface OfflineMemberDepartment {
    readonly id: number;
    readonly name: string;
}

/**
 * 宿主成员目录：Writer 限制编辑「指定成员」的数据来源（通常由宿主按云端登录态请求）。
 * 宿主未登录或没有成员数据时不要提供，Writer 会把「指定成员」与成员搜索置灰。
 */
export declare interface OfflineMemberDirectory {
    /** 最近联系人：选人面板首屏。 */
    recentContacts(): Promise<readonly OfflineMember[]>;
    /** 按关键字搜索成员与部门；`page` 从 0 开始，`hasMore` 表示还有下一页。 */
    search(query: {
        readonly keyword: string;
        readonly page: number;
    }): Promise<{
        readonly users: readonly OfflineMember[];
        readonly departments: readonly OfflineMemberDepartment[];
        readonly hasMore: boolean;
    }>;
    /** 部门下钻：`page` 从 1 开始；子部门只需在第 1 页给出，`total` 为部门成员总数。 */
    department(query: {
        readonly departmentId: number;
        readonly page: number;
        readonly pageSize: number;
    }): Promise<{
        readonly departments: readonly OfflineMemberDepartment[];
        readonly users: readonly OfflineMember[];
        readonly total: number;
    }>;
    /** 按 ID 取单个成员：规则卡片、选人回显用它补全名字与头像。 */
    userInfo(userId: number): Promise<OfflineMember>;
}

export declare interface OfflinePdfApi {
    /** The page's current PDF bytes, for comparison with the snapshot Kit composed. */
    exportSnapshot(): Promise<ArrayBuffer>;
    /** Undoes one step like the ribbon button; does nothing while undo is unavailable. Refused while the page cannot edit. */
    undo(): Promise<void>;
    /** Redoes one step; same rules as undo. */
    redo(): Promise<void>;
    /** Whether undo and redo are available in the editor (the PDF SDK's own state, without the page's checks). */
    getUndoRedoState(): OfflinePdfUndoRedoState;
    /** Called when undo or redo availability changes. Returns the function that removes the listener. */
    addUndoRedoStateChangedListener(listener: (state: OfflinePdfUndoRedoState) => void): () => void;
}

declare interface OfflinePdfBaseOptions extends OfflineEditorBaseOptions {
    suite: "pdf";
    /** Host font package: the editor embeds Noto Sans/Serif SC TrueType faces from it. */
    productFontCatalog?: OfflineWriterProductFontCatalog;
    /** Faces the host licenses for embedding; preferred over productFontCatalog when given. */
    embeddableFonts?: readonly OfflinePdfEmbeddableFont[];
    /** PDF changesets are whole snapshots; there is no revision to continue. */
    nextChangeSetRevision?: never;
    user?: never;
    link?: never;
    help?: never;
    viewPreferences?: never;
    onSdkError?: never;
}

/**
 * A TrueType face the host allows the editor to embed into user PDFs. Redistribution must be licensed,
 * so the host declares these explicitly instead of the editor picking installed fonts.
 */
export declare interface OfflinePdfEmbeddableFont {
    family: string;
    weight: number;
    /** Read through the font provider, like Writer product fonts. */
    resourceId: string;
    hash: `sha256:${string}`;
}

export declare type OfflinePdfOptions = OfflinePdfBaseOptions & ({
    mode: "readonly";
    attachment?: OfflineEditorAttachment & {
        store?: never;
    };
} | {
    mode: "edit";
    attachment: OfflineEditableAttachment & {
        store: OfflineMediaStore;
    };
});

/** PDF SDK 的撤销、重做状态（`PdfUndoRedoState`）。 */
export declare interface OfflinePdfUndoRedoState {
    readonly canUndo: boolean;
    readonly canRedo: boolean;
}

export declare type OfflinePickedFile = OfflineRawPickedFile | OfflineLocalPickedFile;

export declare interface OfflinePresentationApi {
    /** The page's current presentation as BOS MOP JSON, for comparison with Kit's composed content. */
    exportSnapshot(): Promise<string>;
    /** The editor's Office.js-shaped API (`PowerPoint.run`, `Office`, `OfficeExtension`). */
    getJsApi(): OfflinePresentationJsApi;
    /** The editor's history (document state, undo, redo and its events), for rolling AI edits back. */
    editorInternals(): OfflinePresentationEditorInternals;
}

declare interface OfflinePresentationBaseOptions extends OfflineEditorBaseOptions {
    suite: "presentation";
    productFontCatalog?: OfflineWriterProductFontCatalog;
    /**
     * 宿主的 pptx 转换端口：`exportPptx`（只读与编辑都用，PowerPoint JS API 的 exportAsBase64 等）与
     * `importPptx`（只在编辑时用，insertSlidesFromBase64）。宿主把两个请求原样转给 Kit；`documentHandle` 取 `file.id`，
     * 传本选项时 `file.id` 应是该文档的 Kit `documentId`。宿主在 `EDITOR_CAPABILITIES.presentationSlidePackage`
     * 为真且 Kit 声明 slidePackage 时才传。
     */
    slidePackage?: OfflinePresentationSlidePackage;
    link?: never;
    help?: never;
    viewPreferences?: never;
    onSdkError?: never;
}

/** The editor events `editorInternals().on()` accepts. */
export declare type OfflinePresentationEditorEvent = "commit" | "state-change";

/**
 * The editor's history, for rolling an AI edit back through the editor itself. Undo and redo go through the
 * editor's own history, so their changes reach the Host through the `change` event and Kit follows the rollback.
 */
export declare interface OfflinePresentationEditorInternals {
    /** The current document state (undo and redo availability, the model store). */
    getDocument(): OfflinePresentationHistoryState;
    /** Undoes the last step of the editor's history. Refused on a read-only page. */
    undo(): void;
    /** Redoes the last undone step. Refused on a read-only page. */
    redo(): void;
    /**
     * Listens for `commit` (a step entered the history) or `state-change` (the editor state, including undo and redo
     * availability, changed). Returns a function that stops listening; listeners stop when the page is destroyed.
     */
    on(event: OfflinePresentationEditorEvent, listener: () => void): () => void;
}

/** The editor's document state, read live on every access. */
export declare interface OfflinePresentationHistoryState {
    /** The editor's own history has a step to undo. */
    readonly canUndo: boolean;
    /** The editor's own history has a step to redo. */
    readonly canRedo: boolean;
    /**
     * The presentation model store. `encodeBinary()` returns the bytes of the current state: compare two results to
     * tell whether undo has brought the presentation back to an earlier state.
     */
    readonly store: {
        encodeBinary(): Uint8Array;
        readonly canUndo: boolean;
    };
}

/**
 * The editor's Office.js-shaped API, bound to this editor instance.
 *
 * `PowerPoint.run(batch)` runs a batch against the open presentation; the namespaces also carry the documented
 * classes and enums. Changes made through it reach the Host through the editor's `change` event like any other edit.
 * The handle stops working once the editor is unmounted or destroyed.
 */
export declare interface OfflinePresentationJsApi {
    /** Office.js `PowerPoint` namespace bound to this editor: `PowerPoint.run(batch)` and the documented classes and enums. */
    readonly PowerPoint: object;
    /** Office.js `Office` namespace. */
    readonly Office: object;
    /** Office.js `OfficeExtension` namespace (error types, `ClientResult` and the like). */
    readonly OfficeExtension: object;
    /** True once the editor behind this handle has been unmounted or destroyed. */
    isDisposed(): boolean;
}

declare type OfflinePresentationOptions = OfflinePresentationBaseOptions & ({
    mode: "readonly";
    user?: never;
    nextChangeSetRevision?: never;
    attachment?: OfflineEditorAttachment & {
        store?: never;
    };
} | {
    mode: "edit";
    /**
     * 本地用户身份，批注作者取它。传了才开放「审阅 > 批注」（批注面板交给 SDK）；不传时批注入口保持置灰，
     * 避免批注作者显示为 Editor。宿主在 `EDITOR_CAPABILITIES.presentationComment` 为真时才传。
     */
    user?: {
        uid: string;
        name: string;
    };
    /** Kit's `nextChangeSetRevision` for this content; the page's changesets continue from it. */
    nextChangeSetRevision: number;
    attachment?: OfflineEditableAttachment;
});

/**
 * 宿主的 pptx 转换端口（「页面 → 宿主」请求 presentation.exportPptx / presentation.importPptx），宿主原样转给 Kit。
 * `documentHandle` 是页面的文档标识（`file.id`；未传时为页面生成的随机标识），宿主据此找到 Kit 文档记录。
 */
export declare interface OfflinePresentationSlidePackage {
    /** 把页面当前快照（MOP JSON，含未保存修改，已按要导出的幻灯片裁好）转成 pptx 字节；只读与编辑都会调用。 */
    exportPptx(request: {
        documentHandle: string;
        content: string;
    }): Promise<Uint8Array>;
    /** 把 pptx 字节转成 MOP JSON（资源已写进当前文档）；只在编辑时调用。 */
    importPptx?(request: {
        documentHandle: string;
        file: Uint8Array;
    }): Promise<{
        content: string;
    }>;
}

declare interface OfflineRawAttachmentPicker {
    open(options: OfflineFilePickerOptions): Promise<OfflineRawPickedFile[]>;
}

declare interface OfflineRawPickedFile {
    name: string;
    size: number;
    type: string;
    path?: string;
    raw: File;
}

export declare interface OfflineSheetApi {
    setFocus(isFocus: boolean): Promise<void>;
    /** Undoes one step like the toolbar button; does nothing while undo is unavailable. Refused while the page cannot edit. */
    undo(): Promise<void>;
    /** Redoes one step; same rules as undo. */
    redo(): Promise<void>;
    /** Whether undo and redo are available in the workbook (Sheet's own state, without the page's checks). */
    getUndoRedoState(): Promise<{
        canUndo: boolean;
        canRedo: boolean;
    }>;
    /**
     * Runs `callback` (which may call any write of this API) as one undo step, like Excel's one `context.sync()`. If it throws and
     * something was already written, that step is undone before the error is passed on (it can then be redone). Any write
     * started while it runs — from the callback or not, including another `batchChanges` or a composed write such as `moveTo`
     * that is not awaited by it — joins the same step and is undone with it; such a joined call does not roll back on its own.
     * Whether something was written is told by the editor's change notification, waited for up to one second after an error: an
     * earlier write whose notification arrives late can be taken as this one's. Refused on a read-only page.
     */
    batchChanges<T>(callback: () => T | Promise<T>): Promise<Awaited<T>>;
    readonly workbook: OfflineSheetWorkbook;
    readonly formula: OfflineSheetFormula;
    readonly names: OfflineSheetNames;
    readonly activeSheet: OfflineSheetWorksheet;
    readonly selections: OfflineSheetSelection[] | null;
    readonly activeCell: OfflineSheetCell | null;
    readonly content: {
        getContent(): Promise<unknown>;
        addChangeListener(listener: (change: unknown) => void): () => void;
    };
    readonly text: {
        get(range?: OfflineSheetRangeValue): Partial<{
            bold: boolean;
            italic: boolean;
            underline: boolean;
            strike: boolean;
            color: string;
            highlight: string;
            size: number | string;
            family: string;
        }>;
    };
    readonly eventSubscription: {
        addViewportSizeChangedListener(listener: (size: {
            width: number;
            height: number;
        }) => void): () => void;
        addSaveStatusChangedListener(listener: (status: string) => void): () => void;
        addErrorListener(listener: (error: {
            code: number | string;
            message?: string;
        }) => void): () => void;
        addUrlChangedListener(listener: (params: unknown) => void): () => void;
        addMouseMoveListener(listener: (params: unknown) => void): () => void;
        addHorizontalScrollListener(listener: () => void): () => void;
        addVerticalScrollListener(listener: () => void): () => void;
        /** Called when undo or redo availability may have changed; read getUndoRedoState() for the value. */
        addUndoRedoStateChangedListener(listener: (state: {
            canUndo: boolean;
            canRedo: boolean;
        }) => void): () => void;
    };
}

declare interface OfflineSheetBaseOptions extends OfflineEditorBaseOptions {
    suite: "sheet";
    /** One of `SHEET_LANGUAGES`. */
    language: OfflineSheetLanguage;
    /** Sheet interface settings; see OfflineSheetUiOptions. Accepted in read-only and edit mode. */
    ui?: OfflineSheetUiOptions;
    productFontCatalog?: never;
    font?: never;
    link?: never;
    help?: never;
    viewPreferences?: never;
    onSdkError?: never;
}

export declare interface OfflineSheetCalculationOptions {
    mode: string;
    iterativeCalculation: boolean;
    maxIterations: number;
    maxChange: number;
}

export declare interface OfflineSheetCell {
    readonly row: number;
    readonly column: number;
    readonly sheetId: string;
    getCellText(): string;
    getCellValue(): OfflineSheetCellValue | null;
    getCellData(): OfflineSheetCellData;
    /** Writes a formula (`=SUM(A1:A3)`) into the cell; `null` clears it. Refused on a read-only page. */
    setCellFormula(formula: string | null, useR1C1?: boolean): void;
    /** Checks or unchecks a checkbox cell. Refused on a read-only page. */
    setCheckbox(checked: boolean): void;
}

export declare interface OfflineSheetCellData {
    value: OfflineSheetCellValue | null;
    [key: string]: unknown;
}

export declare type OfflineSheetCellValue = {
    type: "primitive";
    value: string | number | boolean;
} | {
    type: "date";
    value: number;
} | {
    type: "calcError";
    value: {
        error: string;
    };
};

/** One cell of `getValuesAsJson()`, shaped like Excel's `Range.valuesAsJson` entry. */
export declare type OfflineSheetCellValueJson = CellValueJson;

/** A chart: its type, data range, position (pixels) and settings (title, legend, axes, data labels…). */
export declare interface OfflineSheetChart extends OfflineSheetFields {
    chartId: string;
    sheetId: string;
    chartType: string;
    range?: OfflineSheetRangeValue;
    position: OfflineSheetChartPosition;
    settings: OfflineSheetFields;
}

export declare interface OfflineSheetChartFromSelection {
    /** The data range; the current selection when omitted. */
    range?: OfflineSheetRangeValue;
    chart?: {
        title?: string;
        legendVisible?: boolean;
        position?: Partial<OfflineSheetChartPosition>;
    };
    [option: string]: unknown;
}

/** A chart drawn as an image: the query it answers plus the PNG as plain base64 (no `data:image/png;base64,` prefix). */
export declare interface OfflineSheetChartImage extends OfflineSheetChartImageQuery {
    image: string;
}

/** Which chart to draw as an image, and at what size in pixels. */
export declare interface OfflineSheetChartImageQuery {
    chartId: string;
    width: number;
    height: number;
    /** Device pixel ratio of the image; the editor's default when left out. */
    pixelRatio?: number;
}

/** Where `charts.addFromSelection()` puts the chart, in cells and pixel offsets. */
export declare interface OfflineSheetChartPosition {
    row: number;
    column: number;
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
    alignToCell?: boolean;
}

/** The charts of one worksheet. `addFromSelection`, `update` and `delete` are refused on a read-only page. */
export declare interface OfflineSheetCharts {
    /** Inserts a chart of the selected (or given) range; resolves with its id and type, or undefined when none was made. */
    addFromSelection(params?: OfflineSheetChartFromSelection): Promise<{
        chartId: string;
        chartType: string;
    } | undefined>;
    /**
     * The chart record as the editor keeps it. Newer Sheet editors also read back
     * `settings.series[i]` name / axisGroup / values / valuesSource / categoriesSource and dataLabels, and `titleVisible` on the
     * chart and its axes; `update` accepts `settings.series[i].dataLabels`. On the Sheet editor locked in this release these keys,
     * and the ones below, are absent.
     * Newer Sheet editors also take Excel-named axis keys on `primaryCategoryAxis` / `primaryValueAxis` / `secondaryValueAxis`, written by
     * `update` and read back here with Office enum strings: `type`, `left` / `top` / `width` / `height` (points, approximate),
     * tick marks, tick label position / spacing / `textOrientation` / `alignment` / `offset` / `multiLevel`, `majorUnit` / `minorUnit`,
     * `scaleType` / `logBase`, `linkNumberFormat`, `displayUnit` / `customDisplayUnit` / `showDisplayUnitLabel`, `visible`,
     * `isBetweenCategories`, `position` / `positionAt`, gridline and axis line formats, `font`, `fill`, axis title orientation / fill /
     * border, `categoryType` and time units (stored, not drawn on a time scale); `primaryCategoryAxis.categoryNamesSource` sets every
     * series' category range (Excel `setCategoryNames`) and `settings.series[i].categories` reads the category values.
     * They also take Excel-named series format keys on `settings.series[i]`, written by `update` and read back here:
     * `fill`, `lineFormat`, `showShadow`, `invertIfNegative` / `invertColor`, `gapWidth` / `overlap` / `varyByCategories`,
     * `explosion` / `firstSliceAngle` / `showLeaderLines` / `doughnutHoleSize`, `markerStyle` / `markerSize` / marker colors,
     * `bubbleScale` / `bubbleSizesSource` (Excel `setBubbleSizes`), `showConnectorLines`, `pointFills`, `xErrorBars` / `yErrorBars`
     * and `binOptions` (Office enum strings). The editor stores them in `settings.seriesOptions` / `settings.seriesFormats`.
     * They also add four chart types: `chartType` `boxwhisker`, `treemap`, `pieOfPie` and `regionMap` (also accepted by
     * `addFromSelection`'s `recommendation.chartType` and by `update`). The editor keeps the type in `settings.extendedChartType`
     * and stores a base type older editors draw instead (columnClustered, sunburst, pie, columnClustered). Their series keys:
     * `boxwhiskerOptions`, `parentLabelStrategy`, `secondPlotSize`, `splitType` / `splitValue`, the ten `gradient*` keys and
     * `mapOptions` (`labelStrategy`, `level`, `projectionType`), with Office enum strings.
     */
    get(chartId: string): Promise<OfflineSheetChart | undefined>;
    getAll(query?: OfflineSheetFields): Promise<OfflineSheetChart[]>;
    /** Changes the chart type, range, position or settings; resolves with the chart as it now is. */
    update(chartId: string, changes: OfflineSheetFields): Promise<OfflineSheetChart>;
    delete(chartId: string): Promise<void>;
    /**
     * Draws charts as images, found by `chartId`: one entry per query, undefined for a chart that is not there.
     * `image` is the PNG as plain base64 without a `data:` prefix, as Excel's `Chart.getImage` returns it.
     * The Sheet editor this package locks resolves with undefined on the offline page (its export goes
     * through a chart export component the page does not mount), so check for an array before reading it.
     */
    export(charts: OfflineSheetChartImageQuery[]): Promise<(OfflineSheetChartImage | undefined)[] | undefined>;
    /**
     * Excel `Chart.activate`: selects the chart as a click would (other objects on its sheet are unselected and the cell
     * selection is put aside), switching to its sheet first. Selection is local and never reaches the document; it is not
     * brought to front, focused or scrolled into view. Rejects with `Chart not found.` for an unknown id; works on a read-only
     * page. Only on newer editors; on older editors the member reads as `undefined`.
     */
    activate?(chartId: string): Promise<void>;
}

/**
 * Conditional formats of one worksheet. Writes are refused on a read-only page. Newer Sheet editors read and write `formulaR1C1` on
 * custom formula rules (relative to the top-left of all the rule's ranges, as the engine evaluates it); the Sheet editor locked in
 * this release ignores it.
 */
export declare interface OfflineSheetConditionalFormats {
    add(rule: OfflineSheetRuleInput): OfflineSheetRule;
    get(ruleId: string): OfflineSheetRule | undefined;
    getAll(query?: OfflineSheetFields): OfflineSheetRule[];
    update(ruleId: string, changes: OfflineSheetFields): OfflineSheetRule;
    /**
     * Replaces a rule with `rule` (any type; `ranges`, `stopIfTrue` and `name` default to the old rule's) at the old rule's place
     * in the priority order: Excel's `changeRuleTo*`, or clearing its style (`update` cannot change the type or drop style keys).
     * The new rule has a new id. One undo step; refused on a read-only page.
     */
    replace(ruleId: string, rule: OfflineSheetRuleInput): Promise<OfflineSheetRule>;
    delete(ruleId: string): void;
    deleteByRange(range: OfflineSheetRangeValue | OfflineSheetRangeValue[]): void;
    clear(): void;
    count(query?: OfflineSheetFields): number;
}

/** Data validations of one worksheet. Writes are refused on a read-only page. */
export declare interface OfflineSheetDataValidations {
    add(rule: OfflineSheetRuleInput): OfflineSheetRule;
    get(ruleId: string): OfflineSheetRule | undefined;
    getAll(query?: OfflineSheetFields): OfflineSheetRule[];
    update(ruleId: string, changes: OfflineSheetFields): OfflineSheetRule;
    delete(ruleId: string): void;
    deleteByRange(range: OfflineSheetRangeValue | OfflineSheetRangeValue[]): void;
    clear(): void;
    count(query?: OfflineSheetFields): number;
    getForCell(cell: {
        row: number;
        column: number;
    }): OfflineSheetRule | undefined;
    /** Whether `value` would pass the rule of the cell. */
    validate(cell: {
        row: number;
        column: number;
    }, value: string | number | boolean | Date | null): boolean;
}

export declare interface OfflineSheetDefinedName extends OfflineSheetFields {
    name: string;
    scope: string;
    formula: string;
}

/** Duplicate values in one worksheet. `remove` is refused on a read-only page. */
export declare interface OfflineSheetDuplicates {
    /** Removes rows whose values repeat in the given columns (all columns of the range when omitted). */
    remove(options?: {
        range?: OfflineSheetRangeValue | OfflineSheetRangeValue[];
        ignoreHeading?: boolean;
        expandRange?: boolean;
        columns?: number[];
    }): void;
    /** Each value that occurs more than once, with how often. */
    count(range?: OfflineSheetRangeValue | OfflineSheetRangeValue[]): {
        value: OfflineSheetCellValue;
        count: number;
    }[];
}

/**
 * Fields of a record the editor returns or accepts (a rule, pivot table, slicer…). The named fields identify it; the
 * others follow the locked Sheet editor and pass through unchanged.
 */
export declare interface OfflineSheetFields {
    [field: string]: unknown;
}

/** The filter of one worksheet. Everything except `get` is refused on a read-only page. */
export declare interface OfflineSheetFilter {
    create(options?: OfflineSheetFields): void;
    delete(): void;
    reset(): void;
    get(): OfflineSheetFilterInfo | undefined;
    apply(options: OfflineSheetFields): void;
    clear(column?: number): void;
    reapply(): void;
    sort(options: OfflineSheetFields): void;
}

export declare interface OfflineSheetFilterInfo extends OfflineSheetFields {
    range: OfflineSheetRangeValue;
    filteredOutRows: number[];
}

/** Options of `range.find`, as Excel's `SearchCriteria` (`searchDirection`: `"Forward"` or `"Backward"`). */
export declare interface OfflineSheetFindOptions {
    completeMatch?: boolean;
    matchCase?: boolean;
    searchDirection?: string;
}

export declare interface OfflineSheetFontFace {
    meta: OfflineSheetFontMeta;
    url?: string;
}

export declare interface OfflineSheetFontMeta {
    name: {
        fontFamily?: Record<string, string>;
        fullName?: Record<string, string>;
        fontSubfamily?: Record<string, string>;
        postScriptName?: Record<string, string>;
    };
    os2?: {
        usWeightClass?: number;
        italic?: boolean;
        isSymbol?: boolean;
    };
}

export declare interface OfflineSheetFonts extends Omit<EditorFontsOptions, "list"> {
    list: {
        getAll(): Promise<OfflineSheetFontFace[]>;
    };
}

/** Workbook calculation. `recalculate` and `setCalculationOptions` are refused on a read-only page. */
export declare interface OfflineSheetFormula {
    /** Recalculates every formula in the workbook. */
    recalculate(): void;
    setCalculationOptions(options: Partial<OfflineSheetCalculationOptions>): void;
    getCalculationOptions(): OfflineSheetCalculationOptions;
}

export declare interface OfflineSheetGroup extends OfflineSheetFields {
    groupId: string;
    sheetId: string;
    type: "rows" | "columns";
    start: number;
    end: number;
    level: number;
    isCollapsed: boolean;
}

/** Row and column groups (outline) of one worksheet. Everything except `get`, `getAll` and `count` is refused on a read-only page. */
export declare interface OfflineSheetGroups {
    add(group: OfflineSheetFields & {
        range: OfflineSheetRangeValue;
    }): OfflineSheetGroup;
    get(groupId: string): OfflineSheetGroup | undefined;
    getAll(query?: OfflineSheetFields): OfflineSheetGroup[];
    delete(groupId: string): void;
    deleteByRange(range: OfflineSheetRangeValue, options?: OfflineSheetFields): void;
    clear(query?: OfflineSheetFields): void;
    expand(groupId: string): void;
    collapse(groupId: string): void;
    expandAll(options?: {
        type?: "rows" | "columns";
        level?: number;
    }): void;
    collapseAll(options?: {
        type?: "rows" | "columns";
        level?: number;
    }): void;
    count(query?: OfflineSheetFields): number;
}

/** A language the Sheet editor can be created in; see `SHEET_LANGUAGES`. */
export declare type OfflineSheetLanguage = typeof SHEET_LANGUAGES[number];

/**
 * Defined names of the workbook. Writes are refused on a read-only page. Newer Sheet editors also read back the evaluated name:
 * `type` (Range / Double / String / Boolean / Error / Array), `value`, `arrayValues` and `rangeAddress` (Excel NamedItem); on the
 * Sheet editor locked in this release these keys are absent. For a range name covering more than 10,000 cells those editors omit
 * `arrayValues` (`value` and `rangeAddress` are still given); read such cells through the range instead.
 */
export declare interface OfflineSheetNames {
    add(name: OfflineSheetFields & {
        name: string;
        formula: string;
    }): OfflineSheetDefinedName;
    get(name: string, target?: OfflineSheetFields): OfflineSheetDefinedName | undefined;
    getAll(query?: OfflineSheetFields): OfflineSheetDefinedName[];
    update(name: string, changes: OfflineSheetFields, target?: OfflineSheetFields): OfflineSheetDefinedName;
    delete(name: string, target?: OfflineSheetFields): void;
    clear(query?: OfflineSheetFields): void;
    count(query?: OfflineSheetFields): number;
}

export declare type OfflineSheetOptions = OfflineSheetBaseOptions & ({
    mode: "readonly";
    user?: never;
    attachment?: OfflineEditorAttachment & {
        store?: never;
    };
} | {
    mode: "edit";
    user: {
        uid: string;
        name: string;
    };
    attachment?: OfflineEditableAttachment;
});

export declare interface OfflineSheetPivotTable extends OfflineSheetFields {
    pivotTableId: string;
    sheetId: string;
}

/**
 * Pivot tables of one worksheet. Writes are refused on a read-only page. Newer Sheet editors also read back `id` on row / column /
 * page / data fields, `items` (Excel PivotItem: id, name, visible, isExpanded) on row / column fields, and `layout` (range,
 * rowLabelRange, columnLabelRange, dataBodyRange, filterAxisRange from the last render); on the Sheet editor locked in this release
 * these keys, and the ones below, are absent.
 * Newer Sheet editors also take optional keys, read back with Excel's defaults when absent: `name` (Excel PivotTable.name; `add` gives
 * 数据透视表N when omitted, names are unique in the workbook), the switches allowMultipleFiltersPerField / enableDataValueEditing /
 * refreshOnOpen / useCustomSortLists and page-field `enableMultipleFilterItems` (stored only), the layout options fillEmptyCells /
 * emptyCellText (written into empty data cells) and altTextTitle / altTextDescription / autoFormat / preserveFormatting /
 * enableFieldList (stored only), and `filter.labelFilter` on row / column / page fields (Excel label filter, applied with
 * excludeValues; value and date filters are refused). refresh is not needed: the editor recalculates when the source changes.
 * Known limit: an older editor client keeps only its own list of definition keys, so one edit of the pivot table there drops
 * the twelve top-level keys above (they read back as their defaults); field-level keys survive.
 * Also on newer Sheet editors, with the same old-client limit for the top-level keys: `layoutType` ('Outline' | 'Tabular'; read back from
 * subtotalTop when absent, Compact is refused), `showFieldHeaders` (false blanks the row / column field name cells) and
 * `blankLineAfterEachItem` (Excel displayBlankLineAfterEachItem: a blank row after each outer row item); row fields read back
 * `subtotals` (Excel Subtotals object: automatic on outer fields that show subtotals, all false on the innermost field) and take
 * function subtotals ({ automatic: false, sum: true, … }) drawn as one row per function.
 * Newer Sheet editors also accept `layoutType: 'Compact'` (row labels in one column, indented by level; values on rows keep one column per
 * field) and `add` defaults a new pivot table to Compact, as Excel does.
 * They also read back `showAllItems: true` on row / column / page fields and accept a boolean `showAllItems` in `update`
 * without storing it: Excel (Windows and Mac) always reads it back as true and the pivot table does not change.
 */
export declare interface OfflineSheetPivotTables {
    add(pivotTable: OfflineSheetFields): OfflineSheetPivotTable;
    get(pivotTableId: string): OfflineSheetPivotTable | undefined;
    getAll(query?: OfflineSheetFields): OfflineSheetPivotTable[];
    update(pivotTableId: string, changes: OfflineSheetFields): OfflineSheetPivotTable;
    delete(pivotTableId: string): void;
    deleteByRange(range: OfflineSheetRangeValue): void;
    count(query?: OfflineSheetFields): number;
}

export declare interface OfflineSheetRange {
    readonly type: "cells" | "rows" | "columns" | "sheet";
    readonly row: number;
    readonly column: number;
    readonly rowCount: number;
    readonly columnCount: number;
    /** Id of the worksheet the range is on (`workbook.getWorksheetById` finds it), like Excel's `Range.worksheet`. */
    readonly sheetId: string;
    getText(): string;
    getHtml(): string;
    getValue(): (OfflineSheetCellValue | null)[][];
    getData(): OfflineSheetCellData[][];
    /** Formulas row by row (`null` for a cell without one), in A1 style or R1C1 style. */
    getFormula(useR1C1?: boolean): (string | null)[][];
    /** A PNG image of the range as a data URL. */
    getImage(): Promise<string>;
    /** The merged areas inside the range (cell ranges), or null when there are none. */
    getSpans(): Extract<OfflineSheetRangeValue, {
        type: "cells";
    }>[] | null;
    /** Merges the range into one cell. Refused on a read-only page. */
    setSpan(options?: {
        skipConfirm?: boolean;
    }): void;
    /** Unmerges every merged area in the range. Refused on a read-only page. */
    removeSpan(): void;
    /** The cells both ranges cover, or null when they do not overlap. Throws for a range on another worksheet. */
    getIntersection(other: OfflineSheetRangeInput): OfflineSheetRange | null;
    /** The smallest range that covers this range and `other`. */
    getBoundingRect(other: OfflineSheetRangeInput): OfflineSheetRange;
    /** The bottom-right cell; for whole rows, columns or the sheet, at the worksheet's last row or column. */
    getLastCell(): OfflineSheetRange;
    /** The last column of the range (a whole column when the range is whole columns or the sheet). */
    getLastColumn(): OfflineSheetRange;
    /**
     * Where Ctrl+arrow from `activeCell` (the top-left cell by default; must be one cell inside this range) stops, as one cell:
     * the end of the block of values it is in, else the next cell with a value, else the worksheet's last row or column.
     * `direction` is Excel's `KeyboardDirection` (`"Up"`, `"Down"`, `"Left"`, `"Right"`, any case). Hidden rows and columns
     * are not skipped; a cell counts as filled when `getValue()` gives a value for it.
     */
    getRangeEdge(direction: string, activeCell?: OfflineSheetRangeInput): OfflineSheetRange;
    /** Values with their types, like Excel's `Range.valuesAsJson` (String, Double, Boolean, Error, Empty; dates as Double). */
    getValuesAsJson(): OfflineSheetCellValueJson[][];
    /** A1-style address, for example `Sheet1!A1:C3`. */
    readonly address: string;
    /** Writes values row by row from the top left of the range; `null` clears a cell. Refused on a read-only page. */
    setValue(values: (OfflineSheetWritableCellValue | null)[][]): void;
    /** Writes values, formulas or styles cell by cell. Refused on a read-only page. */
    setData(data: OfflineSheetWritableCellData[][]): void;
    /** Makes this range the worksheet's selection. */
    select(): void;
    /** Clears values, formulas and styles of the range. Refused on a read-only page. */
    clearAll(): void;
    /** Clears the styles of the range and keeps its values. Refused on a read-only page. */
    clearStyle(): void;
    /**
     * Excel `RangeFormat.adjustIndent`: adds `amount` (a whole number, may be negative) to each cell's indent and keeps the
     * result within 0–250, Excel's indent range (that Excel clamps rather than fails at the edges is not recorded). One undo
     * step; refused on a read-only page.
     */
    adjustIndent(amount: number): Promise<void>;
    /**
     * Excel `Range.format.borders` (RangeBorderCollection), inferred from `getData` because the editor keeps borders per cell
     * only: always 8 sides in Excel's BorderIndex order (EdgeTop, EdgeBottom, EdgeLeft, EdgeRight, InsideVertical,
     * InsideHorizontal, DiagonalDown, DiagonalUp; `sideIndex` is the side name). An outer side counts when every cell on that
     * edge has it, an inside side when any shared edge has it, a diagonal when any cell has it; `border` is the editor's
     * `[color, lineStyle]` of the first such cell or null. Each side's `tintAndShade` is 0 (the editor has no tint); the
     * collection's is 0 only when all 8 sides have a line, else null. See compose.ts `borderCollection`.
     */
    getBorders(): {
        count: number;
        tintAndShade: number | null;
        items: {
            sideIndex: string;
            border: unknown[] | null;
            tintAndShade: number;
        }[];
    };
    /**
     * Excel `Range.copyFrom` for `copyType` `"Values"` only (other types are refused): the values of `source` (a range, range
     * value or same-sheet address) go to the cells starting at this range's top-left cell. A formula whose value is not
     * calculated yet makes it fail rather than copy an empty cell. One undo step; refused on a read-only page.
     */
    copyFrom(source: OfflineSheetRangeInput, copyType?: string): Promise<void>;
    /**
     * Excel `Range.moveTo`: moves values and styles to the cells starting at `destination`'s top-left cell and clears this range.
     * A range holding formulas is refused (the editor cannot make references follow the move). Unlike Excel, formulas elsewhere
     * that point at the moved cells are not updated, and merged cells, conditional formats and data validations stay where they
     * were. One undo step; refused on a read-only page.
     */
    moveTo(destination: OfflineSheetRangeInput): Promise<void>;
    /**
     * Excel `Range.getSpecialCells`: the cells of the range that are `"Constants"` (filtered by `valueType`, Excel's
     * `SpecialCellValueType`), `"Formulas"` or `"Blanks"`, as ranges. Cells in a row are joined, then rows with the same columns;
     * the address matches Excel when the cells form rectangles. Empty when no cell matches (Excel throws ItemNotFound).
     */
    getSpecialCells(cellType: string, valueType?: string): OfflineSheetRange[];
    /**
     * Excel `Range.find` inside this range: the first cell (row by row; the last with `searchDirection: "Backward"`) whose
     * displayed text contains `text` (equals it with `completeMatch`; case-sensitive with `matchCase`), or null. Uses the
     * workbook search, so hidden rows count; Excel's start after the top-left cell is not followed.
     */
    find(text: string, options?: OfflineSheetFindOptions): Promise<OfflineSheetRange | null>;
    /** Where the range is drawn, relative to the browser window; null when it is outside the visible area. */
    getBounding(): {
        left: number;
        top: number;
        width: number;
        height: number;
    } | null;
}

/** Another range for the range operations: a range, a range value, or an A1 address (`"C3:F8"`, `"Sheet1!B:B"`) on the same worksheet. */
export declare type OfflineSheetRangeInput = OfflineSheetRange | OfflineSheetRangeValue | string;

export declare type OfflineSheetRangeValue = {
    type: "cells";
    row: number;
    rowCount: number;
    column: number;
    columnCount: number;
} | {
    type: "rows";
    row: number;
    rowCount: number;
} | {
    type: "columns";
    column: number;
    columnCount: number;
} | {
    type: "sheet";
};

/** A cell note (Excel's note; Sheet calls it a remark). */
export declare interface OfflineSheetRemark extends OfflineSheetFields {
    sheetId: string;
    row: number;
    column: number;
    content: string;
}

/** Notes of one worksheet. Writes are refused on a read-only page. */
export declare interface OfflineSheetRemarks {
    add(remark: OfflineSheetFields & {
        row: number;
        column: number;
        content: string;
    }): void;
    getByCell(row: number, column: number): OfflineSheetRemark | undefined;
    getContent(row: number, column: number): string | undefined;
    getAll(query?: OfflineSheetFields): OfflineSheetRemark[];
    update(remark: OfflineSheetFields & {
        row: number;
        column: number;
    }): void;
    deleteByCell(row: number, column: number): void;
    deleteByRange(range?: OfflineSheetRangeValue | OfflineSheetRangeValue[]): void;
}

/** A conditional format or data validation rule; `type` names the kind of rule. */
export declare interface OfflineSheetRule extends OfflineSheetFields {
    id: string;
    type: string;
    ranges: OfflineSheetRangeValue[];
}

/** Rule input: the rule fields without `id`, with `ranges` (or one `range`) it applies to. */
export declare type OfflineSheetRuleInput = OfflineSheetFields & {
    type: string;
};

export declare interface OfflineSheetSelection {
    getRange(value?: OfflineSheetRangeValue): OfflineSheetRange | null;
    setRange(value: OfflineSheetRangeValue | null): void;
}

export declare interface OfflineSheetSlicer extends OfflineSheetFields {
    slicerId: string;
    sheetId: string;
}

/**
 * Slicers of one worksheet. Writes are refused on a read-only page. Newer Sheet editors also return
 * `name` (Excel `Slicer.name`) on a slicer and on each of its items: an item without a stored name reads as its field name, or
 * the smallest free `"<field> N"` when that is taken; names are unique in the workbook, compared without case. `update` and
 * `updateItem` take `name` and throw when it is taken.
 */
export declare interface OfflineSheetSlicers {
    add(slicer: OfflineSheetFields): OfflineSheetSlicer;
    get(slicerId: string): OfflineSheetSlicer | undefined;
    getAll(query?: OfflineSheetFields): OfflineSheetSlicer[];
    update(slicerId: string, changes: OfflineSheetFields): OfflineSheetSlicer;
    updateItem(slicerId: string, fieldIndex: number, changes: OfflineSheetFields): OfflineSheetFields;
    setFilter(slicerId: string, fieldIndex: number, options: OfflineSheetFields): OfflineSheetFields;
    clearFilter(slicerId: string, fieldIndex?: number): void;
    delete(slicerId: string): void;
    deleteItem(slicerId: string, fieldIndex: number): void;
    count(query?: OfflineSheetFields): number;
    /**
     * Excel `Slicer.slicerItems` for the field at `fieldIndex` (0 by default) of a slicer on a pivot table: one item per distinct
     * value of that source column below its header (compared without case; empty cells make no item), numbers first, then text
     * in alphabetical order; `isSelected` is true for every item while the slicer has no filter. `key` and `name` are the value
     * as text. A slicer on another kind of source is refused. `hasData` (Excel SlicerItem.hasData) is inferred here: true when a
     * source row with this item survives the other pivot fields' `excludeValues` (compared as the cell value's text; a label
     * filter on another field is not taken into account).
     */
    getItems(slicerId: string, fieldIndex?: number): {
        key: string;
        name: string;
        isSelected: boolean;
        hasData: boolean;
    }[];
}

/** Excel `TableSort.apply` arguments: `key` counts columns from the table's first column. */
export declare interface OfflineSheetTableSortOptions {
    fields: {
        key: number;
        ascending?: boolean;
    }[];
    matchCase?: boolean;
    method?: "PinYin" | "StrokeCount";
}

/**
 * A table style applied to a range (Sheet's counterpart of an Excel table). Newer Sheet editors also
 * return `sort`: Excel `TableSort` `{ fields: { key, ascending }[]; matchCase; method: "PinYin" | "StrokeCount" }`, empty
 * fields when the table has no sort state (it is kept in `ext.sort`, which also holds each field's title as `name`).
 */
export declare interface OfflineSheetTableStyle extends OfflineSheetFields {
    id: string;
    range: OfflineSheetRangeValue;
}

/** Table styles of one worksheet. Writes are refused on a read-only page. */
export declare interface OfflineSheetTableStyles {
    /**
     * Applies a table style to `range`. Like Excel's `tables.add`, the new table shows filter buttons unless `style.filter` is
     * given or `style.firstRow` is false (the editor's own default is no filter buttons; tables created in the editor UI keep it).
     */
    add(style: OfflineSheetFields & {
        range: OfflineSheetRangeValue;
    }): OfflineSheetTableStyle;
    get(styleId: string): OfflineSheetTableStyle | undefined;
    getAll(query?: OfflineSheetFields): OfflineSheetTableStyle[];
    update(styleId: string, changes: OfflineSheetFields): OfflineSheetTableStyle;
    /**
     * Excel `Table.showTotals`: turns the total row on by growing the table one row down (that row must be empty and inside the
     * worksheet) and setting `style.totalRow`, or off by shrinking it one row, clearing that row and `style.totalRow`. Nothing
     * happens when it is already so.
     * One undo step; refused on a read-only page.
     */
    setTotalRow(styleId: string, show: boolean): Promise<void>;
    /**
     * Excel `TableSort.apply`: sorts the rows below the title row (and above the total row) and keeps the sort state. Needs a newer
     * Sheet editor; `undefined` on the Sheet editor locked in this release.
     * One undo step; refused on a read-only page.
     */
    sort?(styleId: string, options: OfflineSheetTableSortOptions): OfflineSheetTableStyle;
    /** Excel `TableSort.reapply`: sorts again by the kept state; nothing happens without one. Same availability as `sort`. */
    reapplySort?(styleId: string): OfflineSheetTableStyle;
    /** Excel `TableSort.clear`: drops the kept sort state; cells stay as they are. Same availability as `sort`. */
    clearSort?(styleId: string): OfflineSheetTableStyle;
    delete(styleId: string): void;
    deleteByRange(range: OfflineSheetRangeValue | OfflineSheetRangeValue[]): void;
    clear(): void;
    count(query?: OfflineSheetFields): number;
}

export declare interface OfflineSheetTextBox extends OfflineSheetFields {
    textBoxId: string;
    sheetId: string;
    position: OfflineSheetFields;
}

/**
 * Text boxes of one worksheet. Writes are refused on a read-only page. Newer Sheet editors read and write `textStyle`
 * horizontalOverflow / verticalOverflow / readingOrder / autoSize (Excel TextFrame horizontalOverflow, verticalOverflow,
 * readingOrder, autoSizeSetting); absent keys read back Clip / Clip / LeftToRight / AutoSizeNone (how the editor draws them),
 * and `add` writes Excel's addTextBox defaults (Overflow / Overflow / LeftToRight / AutoSizeShapeToFitText). Newer editors also make
 * autoSize take effect (ShapeToFitText sets the box height, TextToFitShape shrinks the font) and adds the optional top-level keys
 * `name`, `altTextTitle`, `altTextDescription`, `lockAspectRatio`, `visible`, `placement` ('TwoCell' | 'OneCell' | 'Absolute'; `add`
 * writes TwoCell, absent reads back OneCell) and `zOrder`; reads also give `level` 0, `connectionSiteCount` 4 and `zOrderPosition`,
 * and `update` takes `zOrder` ('BringToFront' | 'BringForward' | 'SendToBack' | 'SendBackward') or a `zOrderPosition`.
 */
export declare interface OfflineSheetTextBoxes {
    add(textBox: OfflineSheetFields): OfflineSheetTextBox;
    get(textBoxId: string): OfflineSheetTextBox | undefined;
    getAll(): OfflineSheetTextBox[];
    update(textBoxId: string, changes: OfflineSheetFields): OfflineSheetTextBox;
    delete(textBoxId: string): void;
}

/** Sheet's own interface settings a Host may choose. */
export declare interface OfflineSheetUiOptions {
    /**
     * The Sheet toolbar's entry for switching to its previous interface. Offline pages have no account-level interface
     * preference to switch, so the entry is hidden unless the Host passes `{ disabled: false }`.
     * `feedbackUrl` (http or https) adds a feedback link to the entry; without it there is none.
     */
    versionSwitch?: {
        disabled?: boolean;
        feedbackUrl?: string;
    };
}

export declare interface OfflineSheetWorkbook {
    getWorksheets(): OfflineSheetWorksheet[];
    getWorksheetById(sheetId: string): OfflineSheetWorksheet | null;
    getActiveWorksheet(): OfflineSheetWorksheet;
    setActiveWorksheet(sheetId: string): void;
    /**
     * Adds a worksheet named `name` at `index` (the end without one) and keeps the current worksheet active, as Excel's
     * `worksheets.add` does: the previous worksheet is active again before this returns. The returned promise settles once its
     * rendering finishes; it throws or rejects if switching back fails, in which case the worksheet has still been added and
     * which worksheet is active is unspecified. Refused on a read-only page.
     */
    addWorksheet(name?: string, index?: number): Promise<void>;
    /** Deletes a worksheet. Refused on a read-only page. */
    deleteWorksheet(sheetId: string): void;
    /**
     * Finds `text` in every worksheet without touching the view; resolves with the matching cells by worksheet id.
     * (`worksheet.search` only highlights matches in the interface.)
     */
    search(text: string): Promise<Record<string, {
        row: number;
        column: number;
        text: string;
    }[]>>;
    /**
     * Excel `Workbook.onSelectionChanged` (and `WorksheetCollection.onSelectionChanged`): `listener` gets each selection change on
     * the worksheets that exist when this is called (worksheets added later are not covered). Returns the unsubscribe function.
     */
    addSelectionChangedListener(listener: (range: {
        sheet: string;
        ranges: OfflineSheetRangeValue[] | null;
    }) => void): () => void;
}

export declare interface OfflineSheetWorksheet {
    readonly id: string;
    readonly name: string;
    readonly isActive: boolean;
    readonly visible: boolean;
    readonly rowCount: number;
    readonly columnCount: number;
    getSelections(): OfflineSheetSelection[] | null;
    getCell(row: number, column: number): OfflineSheetCell | null;
    getActiveCell(): OfflineSheetCell | null;
    getPhysicalPosition(range: OfflineSheetRangeValue): {
        left: number;
        top: number;
        width: number;
        height: number;
    } | null;
    addRangeListener(listener: (range: {
        sheet: string;
        ranges: OfflineSheetRangeValue[] | null;
    }) => void): () => void;
    setActiveCell(cell: {
        row: number;
        column: number;
    }): void;
    locateCell(row: number, column: number): void;
    search(text: string, range?: OfflineSheetRangeValue | OfflineSheetRangeValue[]): void;
    cancelSearch(): void;
    getViewportSize(): {
        width: number;
        height: number;
    };
    /** The range described by `range`, or null when the worksheet has no such range. */
    getRange(range: OfflineSheetRangeValue): OfflineSheetRange | null;
    /** The range from A1 to the last cell with content, or null for an empty worksheet. */
    getUsedRange(): OfflineSheetRange | null;
    /**
     * Excel `Worksheet.getRanges`: reads several A1 areas of this worksheet at once (`"A1:B1, C3"`, comma separated, spaces
     * ignored, an optional sheet name that must be this worksheet). Only parses the address; nothing is written. `address`
     * joins each area's address with `,` (`Sheet1!A1:B1,Sheet1!C3`); `areas` are plain cell ranges. Whole rows or columns
     * (`A:A`, `3:3`) are refused with an invalid-request error (no recorded Excel answer for their address form yet).
     */
    getRanges(address: string): {
        address: string;
        areaCount: number;
        areas: Extract<OfflineSheetRangeValue, {
            type: "cells";
        }>[];
    };
    /** Shows or hides this worksheet (its tab); `visible` reads it back. Refused on a read-only page. */
    setVisible(visible: boolean): void;
    /** The write operations below are refused on a read-only page. */
    rename(name: string): void;
    addRows(index: number, count: number, direction?: "up" | "down"): void;
    addColumns(index: number, count: number, direction?: "left" | "right"): void;
    deleteRows(index: number, count: number): void;
    deleteColumns(index: number, count: number): void;
    setColumnsWidth(columns: {
        column: number;
        width: number;
    }[]): void;
    setFrozenRowCount(count: number): void;
    getFrozenRowCount(): number;
    setFrozenColumnCount(count: number): void;
    getFrozenColumnCount(): number;
    setGridlineVisible(visible: boolean): void;
    getGridlineVisible(): boolean;
    /** Sets the sheet tab color (`#RRGGBB`). */
    setTabColor(color: string): void;
    getTabColor(): string | undefined;
    /** Sorts `range` (the used range when omitted) by the conditions in order. */
    sort(options: {
        range?: OfflineSheetRangeValue;
        conditions: OfflineSheetFields[];
        ignoreHeading?: boolean;
    }): void;
    /** Fills `target` from `source` (series, copy, or `intelligent` like flash fill). */
    fill(options: {
        source: OfflineSheetRangeValue;
        target: OfflineSheetRangeValue;
        type?: string;
        direction?: string;
    }): void;
    /** Replaces `oldText` with `newText` in the worksheet or the given ranges; reports the cells replaced and those that failed. */
    replace(oldText: string, newText: string, range?: OfflineSheetRangeValue | OfflineSheetRangeValue[]): {
        replaced: OfflineSheetFields[];
        failed: OfflineSheetFields[];
    };
    /** Row heights and column widths are in pixels. */
    setRowsHeight(rows: {
        row: number;
        height: number;
    }[]): void;
    getRowHeight(row: number): number;
    getColumnWidth(column: number): number;
    /**
     * Fits row heights to their content (Excel autofitRows). Needs a newer Sheet editor; `undefined` on the Sheet editor locked in
     * this release.
     */
    autoFitRows?(rows: number[]): void;
    /** Fits column widths to their content (Excel autofitColumns). Same availability as `autoFitRows`. */
    autoFitColumns?(columns: number[]): void;
    /**
     * The worksheet's default row height and column width in pixels (Excel standardHeight / standardWidth); read only. Same
     * availability as `autoFitRows`.
     */
    getStandardSize?(): {
        rowHeight: number;
        columnWidth: number;
    };
    setRowsVisible(rows: number[], visible: boolean): void;
    getRowVisible(row: number): boolean;
    setColumnsVisible(columns: number[], visible: boolean): void;
    getColumnVisible(column: number): boolean;
    readonly charts: OfflineSheetCharts;
    readonly pivotTables: OfflineSheetPivotTables;
    readonly conditionalFormats: OfflineSheetConditionalFormats;
    readonly dataValidations: OfflineSheetDataValidations;
    readonly filter: OfflineSheetFilter;
    readonly slicers: OfflineSheetSlicers;
    readonly tableStyles: OfflineSheetTableStyles;
    readonly groups: OfflineSheetGroups;
    readonly duplicates: OfflineSheetDuplicates;
    readonly remarks: OfflineSheetRemarks;
    readonly textBoxes: OfflineSheetTextBoxes;
}

/**
 * One cell for `setData()`: a value, a formula or text, plus style keys the editor understands
 * (`bold`, `italic`, `underline`, `strike`, `color`, `background`, `fontFamily`, `fontSize`, `align`, `vertical`,
 * `wrap`, `format`, borders…). Keys the editor does not know are ignored by it.
 */
export declare interface OfflineSheetWritableCellData {
    value?: string | number | boolean | Date | null;
    formula?: string | null;
    /** With `formula`: keep a leading `=` as text. */
    quotePrefix?: boolean;
    text?: string | null;
    [style: string]: unknown;
}

/** A value `setValue()` writes: anything a cell holds except a calculation error. */
export declare type OfflineSheetWritableCellValue = Exclude<OfflineSheetCellValue, {
    type: "calcError";
}>;

export declare type OfflineSystemFontCatalogResult = {
    status: "available";
    pending: boolean;
    catalog: Omit<AdminFontCatalogResponse, "generatedAt">;
} | {
    status: "unavailable";
    reason: "provider-missing" | "timeout" | "query-failed";
};

export declare interface OfflineWriterApi {
    readonly Word: object;
    readonly Office: object;
    readonly OfficeExtension: object;
    getProfileIdentity(): Readonly<{
        id: string;
        version: string;
    }>;
    isDisposed(): boolean;
    readonly bookmarks: {
        list(query?: {
            limit: number;
        }): Promise<BookmarkListResult>;
    };
    /** The page's current document as BOS MOW JSON, for comparison with Kit's composed content. */
    exportSnapshot(): Promise<string>;
}

export declare type OfflineWriterAttachmentPicker = OfflineAttachmentPicker;

declare interface OfflineWriterBaseOptions extends OfflineEditorBaseOptions {
    suite: "document";
    productFontCatalog?: OfflineWriterProductFontCatalog;
    user?: {
        uid: string;
        name: string;
        /**
         * 宿主给未登录用户分配的匿名身份（如桌面端按安装分配的机器码 uid）时传 `true`；省略或 `false` 表示已登录。
         * Kit 原样透传给 Writer SDK，由 Writer 判定匿名用户不是文件创建者、限制编辑入口提示先登录。
         */
        anonymous?: boolean;
    };
    /** Edit-restriction services, e.g. `createEditRestrictionServices(host)` over a Kit Host. */
    editRestriction?: OfflineEditRestrictionServices;
    /**
     * 文档记录的创建者 ID：Kit（能力 documentCreator）在 Writer 文档的 open / content 响应里给出的 `creatorId`，
     * 没有该字段时传 `null`。给出后只有 `user.uid` 与它相同的用户是文件创建者，可以管理限制编辑；其他人（含
     * 导入的、别人创建的文档）入口禁用并提示「仅文件创建者可执行此操作」。省略时保持原行为：本地用户即创建者。
     * 只在同时传 `editRestriction` 与 `user` 时生效。能力 `EDITOR_CAPABILITIES.writerFileCreator`。
     */
    fileCreator?: string | null;
    /**
     * 限制编辑「指定成员」的成员目录（宿主按云端登录态提供成员数据）。只在已登录（`user` 非 anonymous）时生效；
     * 不提供时「指定成员」与成员搜索保持置灰。
     */
    memberDirectory?: OfflineMemberDirectory;
    link?: OfflineWriterLinkGenerator;
    /** Host main-process clipboard reader and remote/local image fetchers, shared by toolbar and context-menu paste. */
    clipboard?: {
        read(): Promise<OfflineClipboardContent>;
        loadRemoteImage?(url: string, signal?: AbortSignal): Promise<Uint8Array>;
        /**
         * 读剪贴板 HTML 里 `file:` 本地图片的字节（WPS mac 复制图片时剪贴板只有指向本地临时文件的 HTML）。
         * `fileUrl` 是 `<img src>` 原文（如 `file:////tmp/b.jpg`、`file:///C:/x.png`，可能含 %XX 编码）；
         * 宿主须只读剪贴板 HTML 中出现的图片文件，任何失败都 reject，Writer 插占位图。
         * 宿主在 `EDITOR_CAPABILITIES.writerClipboardLocalImage` 为真时才传；旧页面包会把它当未知键拒绝。
         */
        loadLocalImage?(fileUrl: string, signal?: AbortSignal): Promise<Uint8Array>;
    };
    fonts?: never;
    help?: {
        helpCenter?: () => void;
        helpConsult?: () => void;
    };
    /** Host-persisted view preferences such as「显示书签」; see OfflineWriterViewPreferences. */
    viewPreferences?: OfflineWriterViewPreferences;
    onSdkError?: (error: OfflineWriterError) => void;
    /**
     * 收窄 Writer 可插入的图片格式（只能收窄）：`{ exclude: ["svg"] }` 或 `{ only: ["png", "jpeg"] }`。
     * 可用范围 = Writer 可插入 ∩ Kit 能写进 docx，见 `getSupportedImageFormats`；`only` 含范围外的格式或任一列表含未知格式时创建报错。
     */
    imageFormats?: OfflineWriterImageFormatsOption;
    /**
     * 剪贴板暂存区：宿主的转发通道（`call` 把 stage-clipboard / resolve-clipboard-resources 原样转给 Kit，`kitRootId`
     * 是 Kit ready 的数据根标识）。暂存与解析由页面包发起；宿主在 `EDITOR_CAPABILITIES.writerClipboardStaging` 为真且 Kit
     * 声明 clipboardStaging 时传。
     */
    clipboardStaging?: OfflineClipboardStagingHost;
    /**
     * DOCX → MOW 转换端口 `{ importDocx({ documentHandle, file }) }`：宿主原样转给 Kit 的 convert-docx-to-mow，返回 Kit 的
     * `{ content, resources }`。页面包装成 Writer SDK 的 `jsApi.word2mowAdapter`，打开 insertOoxml、insertFileFromBase64 与
     * retrieveStylesFromBase64；只读与编辑都接受。`documentHandle` 取 `file.id`，传本选项时 `file.id` 应是该文档的 Kit
     * `documentId`。宿主在 `EDITOR_CAPABILITIES.writerDocxPackage` 为真且 Kit 声明 docxPackage 时才传。
     */
    docxPackage?: OfflineWriterDocxPackage;
}

/**
 * Writer 宿主的 DOCX → MOW 转换端口：宿主把请求原样转给 Kit 的 `convert-docx-to-mow`（documentId 取 `documentHandle`），
 * 把 Kit 成功响应的 `content`、`resources` 原样返回；失败时 reject，带 Kit 的错误码 `code`。
 */
export declare interface OfflineWriterDocxPackage {
    importDocx(request: {
        documentHandle: string;
        file: Uint8Array;
    }): Promise<{
        content: string;
        resources: readonly {
            key: string;
            base64: string;
        }[];
    }>;
}

export declare interface OfflineWriterError {
    code: string;
    severity: "info" | "warning" | "error" | "fatal";
    retriable: boolean;
    message: string;
    blockedReason?: {
        reasonCode: "writer-collaboration-baseline-unprovable";
        terminal: true;
        documentGeneration: number;
    };
}

export declare type OfflineWriterFilePickerOptions = OfflineFilePickerOptions;

/** 产品对 Writer 图片格式的收窄：二选一。推荐 `exclude`，Writer 与 Kit 新支持的格式会自动开放。 */
export declare type OfflineWriterImageFormatsOption = {
    readonly exclude: readonly string[];
    readonly only?: never;
} | {
    readonly only: readonly string[];
    readonly exclude?: never;
};

export declare interface OfflineWriterImageFormatsReport {
    /** 实际开放的格式 id，按 Writer 格式表顺序。 */
    readonly effective: readonly string[];
    /** Writer 可插入的格式 id（不含新插入已暂停的格式）。 */
    readonly writer: readonly string[];
    /** Kit 能写进 docx 的格式 id，即能存的集合。 */
    readonly kit: readonly string[];
    /** 新插入时经归一化转换后可用的格式 id（如 webp），不进 `effective`，转换结果本来就在 `effective` 里。 */
    readonly convertible: readonly string[];
    /** Writer 格式表里未开放的格式，以及缺在哪一层。`convertible` 里的格式不列在这里。 */
    readonly excluded: readonly {
        readonly id: string;
        readonly layer: WriterImageFormatLayer;
        readonly reason: string;
    }[];
}

export declare interface OfflineWriterLinkGenerator {
    generate(params: {
        fileGuid: string;
        type: string;
        hash?: string;
        [key: string]: unknown;
    }): Promise<string>;
}

export declare type OfflineWriterOptions = OfflineWriterBaseOptions & ({
    mode: "readonly";
    nextChangeSetRevision?: never;
    attachment?: OfflineEditorAttachment & {
        store?: never;
    };
} | {
    mode: "edit";
    /** Kit's `nextChangeSetRevision` for this content; the page's changesets continue from it. */
    nextChangeSetRevision: number;
    attachment?: OfflineEditableAttachment;
});

export declare type OfflineWriterPickedFile = OfflinePickedFile;

export declare interface OfflineWriterProductFontCatalog extends Omit<AdminFontCatalogResponse, "fonts"> {
    readonly fonts: readonly OfflineWriterProductFontFace[];
    readonly fallback: FontFallbackConfig;
}

export declare type OfflineWriterProductFontFace = AdminFontFace & {
    readonly syntheticBoldAdvance?: "one-design-unit";
};

export declare type OfflineWriterResources = OfflineEditorResources;

/**
 * Host-persisted Writer view preferences (Writer `viewPreferences`). Writer never writes them into the document;
 * the Host restores `showBookmarkMarks` on creation and saves it from `onShowBookmarkMarksChange`.
 */
export declare interface OfflineWriterViewPreferences {
    /** Restored「显示书签」value; absent keeps Writer's default (hidden). */
    showBookmarkMarks?: boolean;
    /** Called after the user toggles「显示书签」so the Host can persist it. */
    onShowBookmarkMarksChange?: (enabled: boolean) => void;
}

/** 页面产生并交给 Host 的变化，以到达顺序交付。 */
export declare interface OutboundChangeset {
    documentHandle: string;
    suite: SuiteKind;
    origin: ChangesetOrigin;
    format: SuiteChange["format"];
    body: string;
    mediaIds?: readonly string[];
}

export declare type PageEventName = "stateChange" | "transferFault" | `${FileIntent}Intent`;

export declare type PageHostConnection = HostBridge;

declare type PageMethod = "state" | "bookmarks.list" | "prepare" | "freeze" | "unfreeze" | "intent" | "destroy";

export declare type PageMethodResult = PageState | BookmarkListResult | null;

/** 页面挂载输入，不创建 Kit 会话或保存工作目录。 */
export declare interface PageMount {
    readonly documentHandle: string;
    readonly suite: SuiteKind;
    readonly content: unknown;
    readonly nextChangeSetRevision?: number;
}

export declare interface PageRequest {
    id: string;
    viewId: string;
    instanceId: number;
    documentHandle: string;
    method: PageMethod;
    params?: unknown;
}

declare type PageStage = "loading" | "ready" | "preparing" | "freezing" | "frozen" | "failed" | "destroyed";

export declare interface PageState {
    viewId: string;
    instanceId: number;
    documentHandle: string;
    suite: SuiteKind;
    stage: PageStage;
    mode: "readonly" | "edit";
    contentReady: boolean;
    transferFault: boolean;
}

export declare type PageStateListener = (state: PageState) => void;

export declare function parseResourceCatalog(input: unknown): ResourceCatalog;

/** 先验证通道数据，再固定目录，防止宿主后续修改当前页面的字体身份。 */
export declare function parseSystemFontCatalog(value: unknown): OfflineSystemFontCatalogResult;

declare type PreparePayloads = readonly SuiteChange[] | Promise<readonly SuiteChange[]>;

export declare type PrepareStep = "endEdit" | "stabilizeFormulaCache" | "flushOnChange";

export declare type PrepareSteps = {
    changeDelivery: "returned";
    endEdit?: () => PreparePayloads;
    stabilizeFormulaCache?: () => PreparePayloads;
    flushOnChange?: () => PreparePayloads;
} | {
    changeDelivery: "callback";
    endEdit?: () => MaybePromise<void>;
    stabilizeFormulaCache?: () => MaybePromise<void>;
    flushOnChange?: () => MaybePromise<void>;
};

/** 按真实异步步骤串行收尾，回调交付与返回值交付只选择一种。 */
export declare function prepareSuite(mount: PageMount, bridge: HostBridge, steps: PrepareSteps): Promise<SuitePrepareResult>;

/** 已求值脚本属于页面全局，不以删除标签伪装回滚；只释放本次持有的样式。 */
export declare function prepareSuiteAssets(input: AssetPreparation): Promise<{
    release(): void;
}>;

/** MOP keeps pictures, video and audio under `media/`; any other attachment original is an embedding. */
export declare function presentationResourceCategory(bucket: "images" | "attachments", mime: string): "media" | "embeddings";

export declare function readWriterManifest(input: unknown): SuiteAssets;

export declare function recordEdit(mount: PageMount, bridge: HostBridge, change: SuiteChange): OutboundChangeset;

/** 发行兼容信息：协议版本、工作根关联表版本、可读的旧关联表版本与降级下限。 */
export declare interface ReleaseCompat {
    readonly protocolVersion: string;
    readonly indexVersion: number;
    readonly readsIndexVersions: readonly number[];
    readonly catalogFormat: number;
    readonly downgradeFloor: string;
}

/** 构建前生成、编进 Kit 二进制与页面包的发行信息（format 1）：版本、渠道、兼容信息与内置编辑器版本。 */
export declare interface ReleaseCore {
    readonly format: 1;
    readonly version: string;
    readonly channel: "stable" | "rc" | "dev";
    readonly compat: ReleaseCompat;
    /** 键为编辑器名（writer、presentation、sheet、pdf）。 */
    readonly editors: Readonly<Record<string, ReleaseEditor>>;
    readonly page: {
        readonly package: string;
        readonly version: string;
    };
}

/** 本发行内置的某个编辑器的版本；开发构建里尚未发版的编辑器为 `null`。 */
export declare interface ReleaseEditor {
    readonly version: string | null;
}

export declare function resolveAssetUrl(base: string, path: string): string;

export declare interface ResourceCatalog {
    format: 1;
    files: Readonly<Record<string, string>>;
    sharedLocales: Readonly<Record<string, {
        path: string;
        namespaces: readonly string[];
    }>>;
    suites: Partial<Record<SuiteKind, SuiteAssets>>;
}

export declare class ResourceError extends Error {
    constructor(message: string, options?: ErrorOptions);
}

/**
 * Interface languages the Sheet editor accepts. The language files ship with the Sheet resources;
 * a language the resource catalog does not carry is rejected when resources load.
 */
export declare const SHEET_LANGUAGES: readonly ["zh-CN", "en-US", "ja-JP", "es-ES", "fr-FR", "de-DE", "ru-RU"];

export declare const SUITE_KINDS: readonly ["document", "sheet", "presentation", "pdf", "markdown", "diagram"];

export declare interface SuiteAssets {
    root: string;
    scripts: readonly string[];
    styles: {
        ltr: readonly string[];
        rtl: readonly string[];
    };
    locales?: Readonly<Record<string, string>>;
    components?: {
        slots: readonly string[];
        scripts: readonly string[];
        styles: readonly string[];
    };
    /** Global `--ui-*` design tokens the suite's UI kit reads but does not define (Sheet, Presentation). */
    theme?: {
        styles: readonly string[];
    };
}

export declare interface SuiteChange {
    format: "mow-v1" | "mop-v1" | "modoc-v1" | "pdf-snapshot-v1" | "markdown-snapshot-v1" | "diagram-snapshot-v1";
    body: string;
    mediaIds?: readonly string[];
}

export declare type SuiteKind = (typeof SUITE_KINDS)[number];

export declare class SuitePrepareError extends Error {
    readonly step: PrepareStep;
    readonly forwarded: readonly OutboundChangeset[];
    constructor(message: string, details: {
        step: PrepareStep;
        forwarded: readonly OutboundChangeset[];
        cause?: unknown;
    });
}

export declare interface SuitePrepareResult {
    forwarded: readonly OutboundChangeset[];
}

export declare class UnsupportedEditorOperation extends Error {
    readonly operation: string;
    constructor(operation: string);
}

export declare type WriterImageFormatLayer = "writer" | "kit" | "config";

export { }
