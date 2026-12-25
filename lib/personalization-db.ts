import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  CustomerDesignRecord,
  ProductLiteInput,
  TemplateVersionSnapshot,
  UniversalTemplate,
  applySnapshotToTemplate,
  extractTemplateSnapshot,
  inferCapabilitiesAndTemplate,
  validateUniversalTemplate,
} from '@/lib/personalization-schema';

const WEBSITE_ROOT = 'website';
const WEBSITE_DOC = 'hscraft.in';
const TEMPLATES_COL = 'personalization_templates';
const DESIGNS_COL = 'customer_designs';

function safeId(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/\//g, '-')
    .replace(/^\.+$/, 'item')
    .slice(0, 120) || `id-${Date.now()}`;
}

export function templateDocRef(templateId: string) {
  return doc(db, WEBSITE_ROOT, WEBSITE_DOC, TEMPLATES_COL, safeId(templateId));
}

export function templatesCollectionRef() {
  return collection(db, WEBSITE_ROOT, WEBSITE_DOC, TEMPLATES_COL);
}

export function customerDesignsCollectionRef() {
  return collection(db, WEBSITE_ROOT, WEBSITE_DOC, DESIGNS_COL);
}

export function customerDesignDocRef(designId: string) {
  return doc(db, WEBSITE_ROOT, WEBSITE_DOC, DESIGNS_COL, safeId(designId));
}

export function subscribeUniversalTemplates(
  onData: (templates: UniversalTemplate[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    templatesCollectionRef(),
    (snap) => {
      const list: UniversalTemplate[] = snap.docs.map((d) => {
        const data = d.data() as UniversalTemplate;
        return {
          ...data,
          id: data.id || d.id,
        };
      });
      onData(list);
    },
    (err) => onError?.(err as Error)
  );
}

export async function getProductTemplateFromFirestore(
  productId: string,
  templateId?: string
): Promise<UniversalTemplate | null> {
  try {
    const candidates = [templateId, `tpl-${productId}`, productId].filter(Boolean) as string[];
    for (const cid of candidates) {
      const snap = await getDoc(templateDocRef(cid));
      if (snap.exists()) {
        return { ...(snap.data() as UniversalTemplate), id: snap.id };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveUniversalTemplateToFirestore(
  template: UniversalTemplate
): Promise<UniversalTemplate> {
  const id = safeId(template.id || `tpl-${template.productId}`);
  const now = Date.now();

  // Preserve previous publishedSnapshot when saving a newer draft so storefront stays intact
  let existingPublished: TemplateVersionSnapshot | undefined = template.publishedSnapshot;
  let existingHistory: TemplateVersionSnapshot[] = Array.isArray(template.versionHistory)
    ? [...template.versionHistory]
    : [];

  if ((template.status === 'draft' || template.status === 'archived') && (!existingPublished || existingHistory.length === 0)) {
    try {
      const existingSnap = await getDoc(templateDocRef(id));
      if (existingSnap.exists()) {
        const prev = existingSnap.data() as UniversalTemplate;
        if (!existingPublished) {
          existingPublished =
            prev.publishedSnapshot ||
            (prev.status === 'published' ? extractTemplateSnapshot(prev) : undefined);
        }
        if (existingHistory.length === 0 && Array.isArray(prev.versionHistory)) {
          existingHistory = prev.versionHistory;
        }
      }
    } catch {
      // Ignore read errors and continue with in-memory snapshot state
    }
  }

  if (template.status === 'published') {
    const check = validateUniversalTemplate(template);
    if (!check.valid) {
      throw new Error(`Cannot publish invalid template: ${check.errors.join(' ')}`);
    }
  }

  const nextSnap = extractTemplateSnapshot({
    ...template,
    id,
    updatedAt: now,
  });

  const mergedHistory = [
    nextSnap,
    ...existingHistory.filter((h) => h.version !== nextSnap.version || h.status !== nextSnap.status),
  ].slice(0, 12);

  const payload: UniversalTemplate = {
    ...template,
    id,
    schemaVersion: 2,
    publishedSnapshot:
      template.status === 'published'
        ? nextSnap
        : template.status === 'archived'
        ? undefined
        : existingPublished,
    versionHistory: mergedHistory,
    updatedAt: now,
    createdAt: template.createdAt || now,
  };

  await setDoc(templateDocRef(payload.id), JSON.parse(JSON.stringify(payload)), { merge: true });

  // Also stamp template metadata onto the product document when published or drafted
  if (payload.productId && payload.categoryId) {
    try {
      const prodDoc = doc(
        db,
        WEBSITE_ROOT,
        WEBSITE_DOC,
        'products',
        safeId(payload.categoryId),
        'products',
        safeId(payload.productTitle || payload.productId)
      );
      await setDoc(
        prodDoc,
        {
          templateId: payload.id,
          templateVersion: payload.version,
          templateStatus: payload.status,
          customizable: payload.capabilities.customizable,
          personalizationEnabled:
            payload.disabledByAdmin ? false : payload.capabilities.customizable,
          capabilities: JSON.parse(JSON.stringify(payload.capabilities)),
          updatedAt: now,
        },
        { merge: true }
      );
    } catch {
      // Ignore if product uses custom doc ID; catalog still reads template collection by productId
    }
  }

  return payload;
}

export async function duplicateUniversalTemplateVersion(
  template: UniversalTemplate,
  asDraft = true
): Promise<UniversalTemplate> {
  const maxHistVersion = (template.versionHistory || []).reduce(
    (m, h) => Math.max(m, h.version || 0),
    0
  );
  const nextVersion = Math.max(Number(template.version) || 1, maxHistVersion) + 1;
  const preservedPublished =
    template.publishedSnapshot ||
    (template.status === 'published' ? extractTemplateSnapshot(template) : undefined);

  const cloned: UniversalTemplate = {
    ...JSON.parse(JSON.stringify(template)),
    id: safeId(`tpl-${template.productId}`),
    version: nextVersion,
    status: asDraft ? 'draft' : 'published',
    publishedSnapshot: preservedPublished,
    isAutoSuggested: false,
    updatedAt: Date.now(),
  };
  return saveUniversalTemplateToFirestore(cloned);
}

export async function rollbackUniversalTemplateVersion(
  template: UniversalTemplate,
  targetSnapshot: TemplateVersionSnapshot,
  publishImmediately = false
): Promise<UniversalTemplate> {
  const maxHistVersion = (template.versionHistory || []).reduce(
    (m, h) => Math.max(m, h.version || 0),
    Number(template.version) || 1
  );
  const nextVersion = maxHistVersion + 1;
  const rolled = applySnapshotToTemplate(
    template,
    targetSnapshot,
    publishImmediately ? 'published' : 'draft',
    nextVersion
  );
  rolled.notes = `Rolled back from v${targetSnapshot.version} into v${nextVersion}`;
  rolled.isAutoSuggested = false;
  rolled.needsManualReview = false;
  return saveUniversalTemplateToFirestore(rolled);
}

export async function deleteUniversalTemplateFromFirestore(templateId: string): Promise<void> {
  await deleteDoc(templateDocRef(templateId));
}

/**
 * Generates and persists starter templates in batches for eligible products missing templates.
 * Uncertain/manual-review products are ALWAYS saved as Draft rather than auto-published.
 */
export async function bootstrapMissingTemplatesInFirestore(
  products: ProductLiteInput[],
  existingTemplates: UniversalTemplate[],
  publishHighConfidence = false
): Promise<number> {
  const byProductId = new Set(existingTemplates.map((t) => t.productId.toLowerCase()));
  const missing = products.filter((p) => !byProductId.has(p.id.toLowerCase()));
  if (missing.length === 0) return 0;

  let created = 0;
  const CHUNK = 350;
  for (let i = 0; i < missing.length; i += CHUNK) {
    const slice = missing.slice(i, i + CHUNK);
    const batch = writeBatch(db);
    for (const prod of slice) {
      const generated = inferCapabilitiesAndTemplate(prod);
      const canAutoPub =
        generated.capabilities.customizable &&
        publishHighConfidence &&
        !generated.needsManualReview &&
        prod.personalizationEnabled !== false;
      generated.status = canAutoPub ? 'published' : 'draft';
      generated.schemaVersion = 2;
      if (generated.status === 'published') {
        generated.publishedSnapshot = extractTemplateSnapshot(generated);
      }
      generated.versionHistory = [extractTemplateSnapshot(generated)];
      const ref = templateDocRef(generated.id);
      batch.set(ref, JSON.parse(JSON.stringify(generated)), { merge: true });
      created += 1;
    }
    await batch.commit();
  }
  return created;
}

export async function saveCustomerDesignToFirestore(
  design: CustomerDesignRecord
): Promise<string> {
  const id = safeId(design.designId || `des-${Date.now().toString(36)}`);
  const clean: CustomerDesignRecord = {
    ...design,
    designId: id,
    updatedAt: Date.now(),
    createdAt: design.createdAt || Date.now(),
  };

  // Prevent Firestore >1MB document rejection when 300 DPI inline buffers are large;
  // Admin Orders tab regenerates full 300 DPI artwork cleanly from preserved slots + templateSnapshot.
  let serialized = JSON.parse(JSON.stringify(clean)) as CustomerDesignRecord;
  if (JSON.stringify(serialized).length > 820_000) {
    serialized = {
      ...serialized,
      frontArtworkUrl: undefined,
      backArtworkUrl: undefined,
    };
  }

  await setDoc(customerDesignDocRef(id), serialized, { merge: true });
  return id;
}

export async function getCustomerDesignFromFirestore(
  designId: string
): Promise<CustomerDesignRecord | null> {
  try {
    const snap = await getDoc(customerDesignDocRef(designId));
    if (!snap.exists()) return null;
    return { ...(snap.data() as CustomerDesignRecord), designId: snap.id };
  } catch {
    return null;
  }
}

export function subscribeCustomerDesigns(
  onData: (designs: CustomerDesignRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    customerDesignsCollectionRef(),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as CustomerDesignRecord), designId: d.id }))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      onData(list);
    },
    (err) => onError?.(err as Error)
  );
}

export async function updateCustomerDesignReview(
  designId: string,
  updates: Partial<
    Pick<
      CustomerDesignRecord,
      'approvalStatus' | 'productionStatus' | 'exportStatus' | 'rejectionReason' | 'frontArtworkUrl' | 'backArtworkUrl'
    >
  >
): Promise<void> {
  await updateDoc(customerDesignDocRef(designId), {
    ...JSON.parse(JSON.stringify(updates)),
    updatedAt: Date.now(),
  });
}

export async function fetchAllTemplatesOnce(): Promise<UniversalTemplate[]> {
  const snap = await getDocs(templatesCollectionRef());
  return snap.docs.map((d) => ({ ...(d.data() as UniversalTemplate), id: d.id }));
}
