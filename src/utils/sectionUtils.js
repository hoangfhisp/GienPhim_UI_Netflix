import { parseItems } from '@/services/movieService';
import { getPath } from '@/utils/lang';

/**
 * Normalize provider section responses into { items, seeAllLink, title }.
 */
export function buildSectionState(res, fallbackTitleKey, t) {
  const items = parseItems(res);
  const routeType = res?.routeType || 'list';
  const seeAllLink = res?.seeAllPath ? `${getPath(routeType)}${res.seeAllPath}` : '';
  const title =
    (res?.titleKey && t?.sections?.[res.titleKey]) ||
    (fallbackTitleKey && t?.sections?.[fallbackTitleKey]) ||
    '';
  return { items, seeAllLink, title };
}
