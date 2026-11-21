import type {Id,Locale} from '../A3.2/contracts';
export interface VerifiedContact {id:Id;userId:Id;kind:'email'|'phone';value:string;verifiedAt?:string;createdAt:string;updatedAt:string}
export interface ReaderUser {id:Id;displayName:string;username:string;emailContactId:Id;phoneContactId?:Id;preferredLocale:Locale;createdAt:string;updatedAt:string}
export interface ReaderSession {id:Id;userId:Id;createdAt:string;lastSeenAt:string;expiresAt:string;revokedAt?:string;deviceLabel:string;current:boolean}
export type ModerationState='pending'|'approved'|'rejected'|'spam';
export interface Comment {id:Id;contentId:Id;contentKind:'article'|'project';authorId:Id;parentId?:Id;body:string;locale:Locale;status:ModerationState;createdAt:string;updatedAt:string}
export interface ModerationEvent {id:Id;commentId:Id;moderatorId:Id;action:'approve'|'reject'|'spam'|'restore'|'reply';reason?:string;createdAt:string}
export type NotificationCategory='reply'|'moderation'|'security'|'account'|'article_announcement'|'newsletter';
export interface Notification {id:Id;userId:Id;category:NotificationCategory;channel:'in_app'|'email'|'sms';createdAt:string;readAt?:string;commentId?:Id;contentId?:Id}
export interface Consent {id:Id;userId:Id;category:'article_announcement'|'newsletter';channel:'email'|'sms';granted:boolean;recordedAt:string;withdrawnAt?:string;policyVersion:string}
export interface NotificationPreferences {userId:Id;reply:{email:boolean;sms:boolean};moderation:{email:boolean;sms:boolean};security:{email:true;sms:boolean};account:{email:true;sms:boolean};subscriptions:Consent[];updatedAt:string}
