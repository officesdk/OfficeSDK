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
    readonly writerClipboard: true;
    readonly writerClipboardLocalImage: true;
    readonly writerAssetCopy: true;
    readonly writerImageFormats: true;
    readonly writerClipboardStaging: true;
    readonly writerViewPreferences: true;
    /** Writer 接受 `memberDirectory`（限制编辑「指定成员」的成员目录）；宿主据此判断能否传入。 */
    readonly writerMemberDirectory: true;
    /** Writer 接受 `fileCreator`（文档记录的创建者，限制编辑入口只对创建者可用）；宿主据此判断能否传入。 */
    readonly writerFileCreator: true;
    readonly undoRedo: true;
    readonly hostUndoRedo: true;
    /** Presentation 编辑接受 `user`（批注作者），传了才开放「审阅 > 批注」；宿主据此判断能否传入。 */
    readonly presentationComment: true;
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

export declare interface OfflineEditableAttachment extends OfflineEditorAttachment {
    store?: OfflineMediaStore;
}

export declare type OfflineEditor = OfflineEditorBase & ({
    readonly suite: "document";
    readonly api: {
        readonly writer: OfflineWriterApi;
    };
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
    on(event: PageEventName, listener: (state: OfflineEditorState) => void): () => void;
    start(): Promise<void>;
    prepare(): Promise<void>;
    request(input: OfflineEditorRequest): Promise<OfflineEditorState | Exclude<PageMethodResult, PageState>>;
    destroy(): Promise<void>;
}

declare interface OfflineEditorBaseOptions {
    container: HTMLElement;
    suite: "document" | "sheet" | "presentation" | "pdf";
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

export declare interface OfflineEditorFile extends OfflineFileMetadata {
    id?: string;
    name?: string;
}

export declare type OfflineEditorOptions = OfflineWriterOptions | OfflineSheetOptions | OfflinePresentationOptions | OfflinePdfOptions;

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
 * - writerImageFormats：Writer 的 `imageFormats` 创建选项与 `getSupportedImageFormats` 查询。
 * - writerClipboardStaging：Writer 的 `clipboardStaging` 创建选项（宿主转发通道 `call` 与 Kit 的 `kitRootId`；
 *   剪贴板暂存与解析由页面包发起）。
 * - writerViewPreferences：Writer 的 `viewPreferences`（宿主保存的「显示书签」偏好）。
 * - undoRedo：四个套件都有 `editor.undo()`、`editor.redo()`、`editor.getUndoRedoState()` 与
 *   `on("undoRedoStateChange")`（经页面把关）；`editor.api.<suite>` 也透出套件自己的撤销、重做接口（同样经页面把关）。
 * - hostUndoRedo：四个套件接受 `hostUndoRedo` 创建选项：撤销、重做由宿主提供，Kit 隐藏套件工具栏（PDF 为功能区）上的
 *   同名按钮，右键菜单与快捷键照常可用。按套件落实由 Kit 负责，宿主不传套件工具栏配置；锁定的套件 SDK 不能把撤销、重做
 *   交给宿主时（如 PDF 0.3.0）不隐藏它自己的按钮，宿主按钮对该套件保持不可用；当前四个套件都支持。
 *   取代 0.3.0-rc.23～rc.25 的 `toolbarOption`（`toolbar` / `menu` 原样透传，已移除）。
 * - presentationComment：Presentation 编辑接受 `user`（本地用户，批注作者），传了才把批注面板交给 SDK、开放「审阅 > 批注」；
 *   旧页面包会把 `user` 当未知键拒绝。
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
    readonly workbook: OfflineSheetWorkbook;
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
    language: "zh-CN";
    /** Sheet interface settings; see OfflineSheetUiOptions. Accepted in read-only and edit mode. */
    ui?: OfflineSheetUiOptions;
    productFontCatalog?: never;
    font?: never;
    link?: never;
    help?: never;
    viewPreferences?: never;
    onSdkError?: never;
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

/** The charts of one worksheet. */
export declare interface OfflineSheetCharts {
    /** Inserts a chart of the selected (or given) range; resolves with its id and type, or undefined when none was made. */
    addFromSelection(params?: OfflineSheetChartFromSelection): Promise<{
        chartId: string;
        chartType: string;
    } | undefined>;
}

export declare type OfflineSheetFontFace = SheetFontFace;

export declare type OfflineSheetFontMeta = SheetFontMeta;

export declare interface OfflineSheetFonts extends SheetFontsOptions {
    list: {
        getAll(): Promise<OfflineSheetFontFace[]>;
    };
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

export declare interface OfflineSheetRange {
    readonly type: "cells" | "rows" | "columns" | "sheet";
    readonly row: number;
    readonly column: number;
    readonly rowCount: number;
    readonly columnCount: number;
    getText(): string;
    getHtml(): string;
    getValue(): (OfflineSheetCellValue | null)[][];
    getData(): OfflineSheetCellData[][];
    /** A1-style address, for example `Sheet1!A1:C3`. */
    readonly address: string;
    /** Writes values row by row from the top left of the range; `null` clears a cell. Refused on a read-only page. */
    setValue(values: (OfflineSheetWritableCellValue | null)[][]): void;
    /** Writes values, formulas or styles cell by cell. Refused on a read-only page. */
    setData(data: OfflineSheetWritableCellData[][]): void;
    /** Makes this range the worksheet's selection. */
    select(): void;
    /** Where the range is drawn, relative to the browser window; null when it is outside the visible area. */
    getBounding(): {
        left: number;
        top: number;
        width: number;
        height: number;
    } | null;
}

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

export declare interface OfflineSheetSelection {
    getRange(value?: OfflineSheetRangeValue): OfflineSheetRange | null;
    setRange(value: OfflineSheetRangeValue | null): void;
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
    /** Adds a worksheet named `name` at `index` (the end without one). Refused on a read-only page. */
    addWorksheet(name?: string, index?: number): void;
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
    readonly charts: OfflineSheetCharts;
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
    /** Writer 可插入的格式 id。 */
    readonly writer: readonly string[];
    /** Kit 能写进 docx 的格式 id。 */
    readonly kit: readonly string[];
    /** Writer 格式表里未开放的格式，以及缺在哪一层。 */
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

declare interface SheetFontFace {
    meta: SheetFontMeta;
    url?: string;
}

declare interface SheetFontMeta {
    name: Pick<EditorFontMeta['name'], 'fontFamily' | 'fullName' | 'fontSubfamily' | 'postScriptName'>;
    os2?: Pick<EditorFontMeta['os2'], 'usWeightClass' | 'italic' | 'isSymbol'>;
}

declare interface SheetFontsOptions extends Omit<EditorFontsOptions, 'list'> {
    list?: { getAll: () => Promise<SheetFontFace[]> };
}

export declare const SUITE_KINDS: readonly ["document", "sheet", "presentation", "pdf"];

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
    format: "mow-v1" | "mop-v1" | "modoc-v1" | "pdf-snapshot-v1";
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
