export type Locale = 'fa' | 'en' | 'tr';
export type PublicationStatus = 'draft' | 'review' | 'scheduled' | 'published' | 'archived';
export type Id = string;
export interface SEO { title: string; description: string; canonicalUrl?: string; noIndex: boolean; socialImageId?: Id }
export interface Translation<T> { id: Id; contentId: Id; locale: Locale; slug: string; status: PublicationStatus; createdAt: string; updatedAt: string; publishedAt?: string; seo: SEO; data: T }
export interface ContentBlock { id: Id; type: 'paragraph' | 'heading' | 'quote' | 'code' | 'image' | 'diagram' | 'list'; text?: string; mediaId?: Id; language?: string; items?: string[] }
export interface ContentEntity<T> { id: Id; createdAt: string; updatedAt: string; translations: Translation<T>[] }
export interface ArticleData { title: string; excerpt: string; authorId: Id; category: string; tags: string[]; blocks: ContentBlock[]; readingMinutes?: number; relatedIds: Id[] }
export type Article = ContentEntity<ArticleData>;
export interface CaseStudyData { title: string; summary: string; role: string; blocks: ContentBlock[]; technologies: string[]; relatedIds: Id[] }
export type CaseStudy = ContentEntity<CaseStudyData>;
export interface ResourceData { title: string; description: string; category: string; version: string; license: string; fileType: string; fileId?: Id; blocks: ContentBlock[]; relatedIds: Id[] }
export type Resource = ContentEntity<ResourceData>;
export interface PageData { title: string; template: 'home' | 'about' | 'custom'; blocks: ContentBlock[] }
export type PageContent = ContentEntity<PageData>;
export interface MediaAsset { id: Id; createdAt: string; updatedAt: string; filename: string; mimeType: string; sizeBytes: number; storageKey?: string; alt: Partial<Record<Locale,string>>; license?: string }
