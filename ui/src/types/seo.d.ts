// ─── Search Intent Types ──────────────────────────────────────────────
export type SearchIntent = 'Comercial' | 'Informativa' | 'Navegación' | 'Transaccional';

// ─── KD Difficulty Level ──────────────────────────────────────────────
export type DifficultyLevel = 'Muy fácil' | 'Fácil' | 'Posible' | 'Difícil' | 'Más difícil' | 'Muy difícil';

// ─── Device Types ─────────────────────────────────────────────────────
export type DeviceType = 'desktop' | 'mobile' | 'tablet';

// ─── Keyword Metrics ──────────────────────────────────────────────────
export interface KeywordMetrics {
  keyword: string;
  volume: number;
  kd: number;
  kdLevel: DifficultyLevel;
  intent: SearchIntent;
  cpc: number;
  competitionLevel: number;
  trend: number[];               // 12 values representing monthly trend
  globalVolume: number;
  results: number;
}

// ─── SERP Result ──────────────────────────────────────────────────────
export interface SerpResult {
  position: number;
  url: string;
  domain: string;
  authorityScore: number;
  backlinks: number;
  referringDomains: number;
  searchTraffic: number;
  searchTrafficCost: number;
  paidKeywords: number;
  isLocalPack?: boolean;
  isFeaturedSnippet?: boolean;
  isPeopleAlsoAsk?: boolean;
}

// ─── Keyword Idea ─────────────────────────────────────────────────────
export interface KeywordIdea {
  keyword: string;
  volume: number;
  kd: number;
  intent: SearchIntent;
  cpc: number;
  trend: number[];
  competitionLevel: number;
}

// ─── Keyword Variation ────────────────────────────────────────────────
export interface KeywordVariation extends KeywordIdea {
  type: 'variation' | 'question' | 'related';
}

// ─── Keyword Cluster ──────────────────────────────────────────────────
export interface KeywordCluster {
  clusterName: string;
  keywords: string[];
  totalVolume: number;
}

// ─── Keyword Strategy ─────────────────────────────────────────────────
export interface KeywordStrategy {
  pillars: string[];
  subTopics: string[];
  clusters: KeywordCluster[];
}

// ─── Country Volume Distribution ──────────────────────────────────────
export interface CountryVolumeDistribution {
  countryCode: string;
  countryName: string;
  volume: number;
  flagEmoji: string;
}

// ─── PLA (Product Listing Ads) ────────────────────────────────────────
export interface PLAResult {
  title: string;
  price: string;
  domain: string;
  imageUrl: string;
}

// ─── Ad Copy ──────────────────────────────────────────────────────────
export interface AdCopy {
  title: string;
  url: string;
  description: string;
}

// ─── Keyword Overview Data ────────────────────────────────────────────
export interface KeywordOverviewData {
  metrics: KeywordMetrics;
  countryDistribution: CountryVolumeDistribution[];
  variations: KeywordVariation[];
  questions: KeywordVariation[];
  relatedKeywords: KeywordVariation[];
  clusters: KeywordCluster[];
  serpResults: SerpResult[];
  plaResults: PLAResult[];
  adCopies: AdCopy[];
  adKeywordHistory: number[];     // monthly ad keyword count
}

// ─── Keyword Magic Tool Row ───────────────────────────────────────────
export interface KeywordMagicRow {
  id: string;
  keyword: string;
  volume: number;
  kd: number;
  intent: SearchIntent;
  cpc: number;
  competitionLevel: number;
  results: number;
  trend: number[];
  serpFeatures: string[];
  lastUpdated: string;
  parentId?: string;              // for hierarchical expansion
  children?: KeywordMagicRow[];
  isExpanded?: boolean;
}

// ─── Semantic Group ───────────────────────────────────────────────────
export interface SemanticGroup {
  name: string;
  count: number;
  volume: number;
  isVisible: boolean;
  subGroups?: SemanticGroup[];
}

// ─── Filter State ─────────────────────────────────────────────────────
export interface FilterState {
  matchType: 'broad' | 'phrase' | 'exact' | 'related';
  minVolume: number | null;
  maxVolume: number | null;
  minKd: number | null;
  maxKd: number | null;
  intent: SearchIntent | null;
  includeKeywords: string;
  excludeKeywords: string;
}

// ─── Navigation Item ──────────────────────────────────────────────────
export interface NavItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  children?: NavItem[];
  isActive?: boolean;
  badge?: string;
}

// ─── Navigation Section ──────────────────────────────────────────────
export interface NavSection {
  title: string;
  items: NavItem[];
}

// ─── Database / Country Option ────────────────────────────────────────
export interface DatabaseOption {
  code: string;
  name: string;
  flagEmoji: string;
}

// ══════════════════════════════════════════════════════════════════════
// ─── COMPETITIVE ANALYSIS MODULE ──────────────────────────────────────
// ══════════════════════════════════════════════════════════════════════

// ─── AI Platform Mention ──────────────────────────────────────────────
export interface AIPlatformMention {
  platform: string;
  iconType: 'chatgpt' | 'google' | 'gemini' | 'perplexity';
  mentions: number;
  citedPages: number;
}

// ─── AI Search Metrics ────────────────────────────────────────────────
export interface AISearchMetrics {
  visibility: number;
  mentions: number;
  citedPages: number;
  platforms: AIPlatformMention[];
}

// ─── SEO Domain Metric ───────────────────────────────────────────────
export interface SEODomainMetric {
  label: string;
  value: string | number;
  change?: string;
  changeDirection?: 'positive' | 'negative' | 'neutral';
  badge?: string;
  tooltip?: string;
  donutValue?: number;
  flagEmoji?: string;
}

// ─── Domain Overview Data ─────────────────────────────────────────────
export interface DomainOverviewData {
  domain: string;
  aiSearch: AISearchMetrics;
  seoMetrics: {
    row1: SEODomainMetric[];
    row2: SEODomainMetric[];
  };
  countryDistribution: CountryDistributionRow[];
  serpPositionDistribution: DonutSegment[];
  trafficChartData: TimeSeriesPoint[];
  keywordChartData: StackedTimeSeriesPoint[];
  organicKeywords: DomainKeywordRow[];
  intentDistribution: IntentDistributionRow[];
  positionDistribution: PositionBarData[];
  competitors: CompetitorRow[];
  competitionMap: ScatterPoint[];
}

// ─── Country Distribution Row ─────────────────────────────────────────
export interface CountryDistributionRow {
  country: string;
  countryCode: string;
  flagEmoji?: string;
  isGlobal?: boolean;
  visibility: number;
  mentions: number;
}

// ─── Donut Chart Segment ──────────────────────────────────────────────
export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

// ─── Time Series Point ────────────────────────────────────────────────
export interface TimeSeriesPoint {
  date: string;
  organic: number;
  paid: number;
  branded: number;
}

// ─── Stacked Time Series Point ────────────────────────────────────────
export interface StackedTimeSeriesPoint {
  date: string;
  top3: number;
  pos4_10: number;
  pos11_20: number;
  pos21_50: number;
  pos51_100: number;
  aiSummaries?: number;
  serpFeatures?: number;
}

// ─── Domain Keyword Row ───────────────────────────────────────────────
export interface DomainKeywordRow {
  keyword: string;
  intent: SearchIntent;
  position: number;
  volume: number | string;
  cpc: number;
  traffic: number;
}

// ─── Intent Distribution Row ──────────────────────────────────────────
export interface IntentDistributionRow {
  intent: string;
  percentage: number;
  keywords: number;
  traffic: number;
  color: string;
}

// ─── Position Bar Data ────────────────────────────────────────────────
export interface PositionBarData {
  range: string;
  percentage: number;
}

// ─── Competitor Row ───────────────────────────────────────────────────
export interface CompetitorRow {
  domain: string;
  competitionLevel: number;
  commonKeywords: number;
  totalKeywords: number;
}

// ─── Scatter Point ────────────────────────────────────────────────────
export interface ScatterPoint {
  domain: string;
  x: number;        // organic keywords
  y: number;        // organic traffic
  color: string;
}

// ─── Organic Positioning Types ────────────────────────────────────────
export interface OrganicPositionRow {
  keyword: string;
  intents: SearchIntent[];
  position: number;
  hasLink: boolean;
  serpFeatures: string[];
  traffic: number;
  trafficPercent: number;
  volume: number | string;
  kd: number;
  kdLevel: 'easy' | 'medium' | 'hard' | 'very-hard';
  url: string;
  lastUpdated: string;
}

export interface OrganicMetrics {
  keywords: number;
  keywordsChange: string;
  traffic: string;
  trafficChange: string;
  trafficCost: string;
  trafficCostChange: string;
}

export interface OrganicCompetitorRow {
  domain: string;
  competitionLevel: number;
  commonKeywords: number;
  organicKeywords: number;
  organicTraffic: string;
  paidKeywords: number;
  paidTraffic: string;
}

// ─── Main Pages Types ─────────────────────────────────────────────────
export interface MainPagesRow {
  url: string;
  traffic: number;
  trafficChange?: number;
  trafficPercent?: number;
  keywords: number;
  kwMiniBar?: string[]; // Array of css colors like ['#fbbc05', '#1a73e8', '#4285f4']
  backlinks: number | string;
}

// ─── Domain Comparison Types ──────────────────────────────────────────
export interface DomainComparisonInput {
  domain: string;
  isOwn: boolean;
  scopeType: 'root' | 'subdomain' | 'url';
  keywordType: 'organic' | 'paid' | 'all';
}

export interface DomainComparisonResult {
  domains: string[];
  metrics: DomainComparisonMetric[];
  keywordOverlap: VennDiagramData;
  topKeywords: DomainComparisonKeyword[];
}

export interface DomainComparisonMetric {
  label: string;
  values: (string | number)[];
}

export interface VennDiagramData {
  sets: { domain: string; count: number }[];
  intersections: { domains: string[]; count: number }[];
}

export interface DomainComparisonKeyword {
  keyword: string;
  intent: SearchIntent;
  volume: number;
  kd: number;
  cpc: number;
  domains: {
    domain: string;
    position: number;
    url: string;
    traffic: number;
  }[];
}

// ─── Keyword Gap Analysis Types ───────────────────────────────────────
export type KeywordGapType = 'shared' | 'missing' | 'weak' | 'strong' | 'unique' | 'all';

export interface KeywordGapRow {
  keyword: string;
  intent: SearchIntent;
  volume: number;
  kd: number;
  cpc: number;
  positions: (number | null)[];       // position per domain, null = not ranking
  positionChanges?: (number | null)[]; // change arrows, null = no data
}

export interface KeywordGapSummary {
  type: KeywordGapType;
  count: number;
  label: string;
  description: string;
}

// ─── Stacked Bar Chart Entry (for keyword charts) ─────────────────────
export interface StackedBarEntry {
  date: string;
  top3: number;
  pos4_10: number;
  pos11_20: number;
  pos21_50: number;
  pos51_100: number;
  serpFeatures: number;
}
