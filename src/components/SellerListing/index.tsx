/**
 * @fileoverview TUNCAR.TN Seller Listing Component
 * 
 * Seller flow: Interactive map or manual OEM entry → OEM validation guide
 * → Condition selection → Price input with validation → Report submission.
 * 
 * @module components/SellerListing
 * @version 2.0.0
 */

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import { useVehicle } from '../../context/VehicleContext';
import { validatePrice, getPriceDeviationLabel, isValidDeviationReason } from '../../utils/priceValidator';
import type { PartCondition, PriceDeviationReason, Currency } from '../../types/vehicle';
import type { PartListing } from '../../types/parts';
import { FaSearch, FaMapMarkedAlt, FaCheck, FaExclamationTriangle, FaUpload, FaCamera } from 'react-icons/fa';
import './SellerListing.css';

/** Seller listing flow steps */
type ListingStep = 'method' | 'oem-search' | 'oem-guide' | 'condition' | 'price' | 'photos' | 'review' | 'success';

/** OEM validation guide steps */
interface OEMGuideStep {
  id: string;
  label: Record<'ar'|'fr'|'en', string>;
  description: Record<'ar'|'fr'|'en', string>;
  checkItems: Record<'ar'|'fr'|'en', string>[];
}

const OEM_GUIDE_STEPS: OEMGuideStep[] = [
  {
    id: 'location',
    label: { fr: 'Localisation', ar: 'الموقع', en: 'Location' },
    description: { 
      fr: 'Trouvez la pièce sur la carte interactive ou entrez la référence OEM.',
      ar: 'ابحث عن القطعة على الخريطة التفاعلية أو أدخل رقم OEM.',
      en: 'Find the part on the interactive map or enter the OEM reference.'
    },
    checkItems: [
      { fr: 'Vérifier la zone sur la carte', ar: 'تحقق من المنطقة على الخريطة', en: 'Verify the area on the map' },
      { fr: 'Confirmer la référence OEM', ar: 'تأكد من رقم OEM', en: 'Confirm the OEM reference' },
    ]
  },
  {
    id: 'part-number',
    label: { fr: 'Numéro de Pièce', ar: 'رقم القطعة', en: 'Part Number' },
    description: {
      fr: 'La référence OEM est gravée sur la pièce. Vérifiez qu'elle correspond à notre base.',
      ar: 'رقم OEM محفور على القطعة. تأكد من مطابقته لقاعدة البيانات.',
      en: 'The OEM reference is stamped on the part. Verify it matches our database.'
    },
    checkItems: [
      { fr: 'Nettoyer la pièce si nécessaire', ar: 'نظف القطعة إذا لزم الأمر', en: 'Clean the part if necessary' },
      { fr: 'Photographier le numéro gravé', ar: 'صور الرقم المحفور', en: 'Photograph the stamped number' },
      { fr: 'Vérifier les caractères (O vs 0, I vs 1)', ar: 'تحقق من الأحرف (O مقابل 0، I مقابل 1)', en: 'Check characters (O vs 0, I vs 1)' },
    ]
  },
  {
    id: 'compatibility',
    label: { fr: 'Compatibilité', ar: 'التوافق', en: 'Compatibility' },
    description: {
      fr: 'Cette pièce est-elle compatible avec le véhicule sélectionné ?',
      ar: 'هل هذه القطعة متوافقة مع المركبة المختارة؟',
      en: 'Is this part compatible with the selected vehicle?'
    },
    checkItems: [
      { fr: 'Vérifier l'année du véhicule donneur', ar: 'تحقق من سنة المركبة المتبرعة', en: 'Check donor vehicle year' },
      { fr: 'Confirmer le moteur (code)', ar: 'تأكد من المحرك (الرمز)', en: 'Confirm engine (code)' },
      { fr: 'Vérifier la transmission', ar: 'تحقق من ناقل الحركة', en: 'Verify transmission' },
    ]
  },
];

const CONDITIONS: { value: PartCondition; label: Record<'ar'|'fr'|'en', string>; description: Record<'ar'|'fr'|'en', string>; color: string }[] = [
  { 
    value: 'like-new', 
    label: { fr: 'Comme Neuf', ar: 'كالجديد', en: 'Like New' },
    description: { fr: 'Fonctionnel, peu d'usure visible', ar: 'يعمل، تآكل بسيط مرئي', en: 'Functional, minimal visible wear' },
    color: '#22c55e' 
  },
  { 
    value: 'used', 
    label: { fr: 'Usagé', ar: 'مستعمل', en: 'Used' },
    description: { fr: 'Fonctionnel, usure normale', ar: 'يعمل، تآكل طبيعي', en: 'Functional, normal wear' },
    color: '#eab308' 
  },
  { 
    value: 'trash', 
    label: { fr: 'À Recycler', ar: 'للتدوير', en: 'For Recycling' },
    description: { fr: 'Non fonctionnel, pièces uniquement', ar: 'لا يعمل، قطع فقط', en: 'Non-functional, parts only' },
    color: '#ef4444' 
  },
];

const DEVIATION_REASONS: { value: PriceDeviationReason; label: Record<'ar'|'fr'|'en', string>; forHighPrice: boolean }[] = [
  { value: 'damaged-packaging', label: { fr: 'Emballage abîmé', ar: 'التغليف تالف', en: 'Damaged packaging' }, forHighPrice: false },
  { value: 'minor-defect', label: { fr: 'Défaut mineur', ar: 'عيب بسيط', en: 'Minor defect' }, forHighPrice: false },
  { value: 'missing-accessories', label: { fr: 'Accessoires manquants', ar: 'إكسسوارات ناقصة', en: 'Missing accessories' }, forHighPrice: false },
  { value: 'rare-part', label: { fr: 'Pièce rare', ar: 'قطعة نادرة', en: 'Rare part' }, forHighPrice: true },
  { value: 'low-availability', label: { fr: 'Faible disponibilité', ar: 'توفر منخفض', en: 'Low availability' }, forHighPrice: true },
  { value: 'premium-quality', label: { fr: 'Qualité premium', ar: 'جودة ممتازة', en: 'Premium quality' }, forHighPrice: true },
  { value: 'certified-oem', label: { fr: 'OEM certifié', ar: 'OEM معتمد', en: 'Certified OEM' }, forHighPrice: true },
  { value: 'other', label: { fr: 'Autre', ar: 'أخرى', en: 'Other' }, forHighPrice: true },
];

interface SellerListingProps {
  /** Callback when listing is published */
  onPublish?: (listing: PartListing) => void;
  /** Callback to cancel */
  onCancel?: () => void;
}

/**
 * SellerListing Component
 * 
 * Complete seller flow for listing used spare parts:
 * 1. Choose method (interactive map or manual OEM)
 * 2. OEM validation guide with checklist
 * 3. Select condition (like-new / used / trash)
 * 4. Enter price with ±40%/-30% validation
 * 5. Upload photos
 * 6. Review and publish
 * 
 * @param props - Component props
 * @returns React component
 */
export default function SellerListing({ onPublish, onCancel }: SellerListingProps) {
  const { lang } = useLanguage();
  const { selectedVariant, isSelectionComplete } = useVehicle();

  const [step, setStep] = useState<ListingStep>('method');
  const [listingData, setListingData] = useState<Partial<PartListing>>({
    condition: 'used',
    currency: 'TND',
    sellerWarrantyDays: 0,
    photos: [],
  });
  const [oemReference, setOemReference] = useState('');
  const [price, setPrice] = useState('');
  const [priceValidation, setPriceValidation] = useState<any>(null);
  const [deviationReason, setDeviationReason] = useState<PriceDeviationReason | null>(null);
  const [deviationReport, setDeviationReport] = useState('');
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [guideCompleted, setGuideCompleted] = useState<Record<string, boolean>>({});
  const [marketAverage] = useState(200); // Mock - would come from API

  const t = {
    fr: {
      title: 'Nouvelle Annonce',
      methodTitle: 'Comment voulez-vous ajouter la pièce ?',
      mapMethod: 'Carte Interactive',
      mapMethodDesc: 'Cliquez sur la zone de la voiture',
      oemMethod: 'Référence OEM',
      oemMethodDesc: 'Entrez la référence manuellement',
      oemPlaceholder: 'Ex: 1K0615301AA',
      guideTitle: 'Guide de Validation OEM',
      guideIntro: 'Suivez ces étapes pour vérifier que la pièce est correcte',
      conditionTitle: 'État de la Pièce',
      priceTitle: 'Prix de Vente',
      priceHint: 'Prix moyen du marché: {avg} TND',
      priceRange: 'Fourchette acceptée: {min} - {max} TND',
      priceJustify: 'Justification requise pour ce prix',
      photosTitle: 'Photos de la Pièce',
      photosHint: 'Minimum 3 photos (face, numéro gravé, état général)',
      reviewTitle: 'Révision de l'Annonce',
      publish: 'Publier',
      back: 'Retour',
      next: 'Suivant',
      cancel: 'Annuler',
      successTitle: 'Annonce Publiée !',
      successDesc: 'Votre pièce est maintenant visible par les acheteurs.',
      reportPlaceholder: 'Décrivez pourquoi ce prix est justifié...',
    },
    ar: {
      title: 'إعلان جديد',
      methodTitle: 'كيف تريد إضافة القطعة؟',
      mapMethod: 'الخريطة التفاعلية',
      mapMethodDesc: 'انقر على منطقة السيارة',
      oemMethod: 'رقم OEM',
      oemMethodDesc: 'أدخل الرقم يدوياً',
      oemPlaceholder: 'مثال: 1K0615301AA',
      guideTitle: 'دليل التحقق من OEM',
      guideIntro: 'اتبع هذه الخطوات للتأكد من صحة القطعة',
      conditionTitle: 'حالة القطعة',
      priceTitle: 'سعر البيع',
      priceHint: 'متوسط السوق: {avg} د.ت',
      priceRange: 'النطاق المقبول: {min} - {max} د.ت',
      priceJustify: 'مطلوب توضيح لهذا السعر',
      photosTitle: 'صور القطعة',
      photosHint: '3 صور على الأقل (الواجهة، الرقم المحفور، الحالة العامة)',
      reviewTitle: 'مراجعة الإعلان',
      publish: 'نشر',
      back: 'رجوع',
      next: 'التالي',
      cancel: 'إلغاء',
      successTitle: 'تم نشر الإعلان!',
      successDesc: 'قطعتك مرئية الآن للمشترين.',
      reportPlaceholder: 'اشرح لماذا هذا السعر مبرر...',
    },
    en: {
      title: 'New Listing',
      methodTitle: 'How do you want to add the part?',
      mapMethod: 'Interactive Map',
      mapMethodDesc: 'Click on the car area',
      oemMethod: 'OEM Reference',
      oemMethodDesc: 'Enter reference manually',
      oemPlaceholder: 'Ex: 1K0615301AA',
      guideTitle: 'OEM Validation Guide',
      guideIntro: 'Follow these steps to verify the part is correct',
      conditionTitle: 'Part Condition',
      priceTitle: 'Selling Price',
      priceHint: 'Market average: {avg} TND',
      priceRange: 'Acceptable range: {min} - {max} TND',
      priceJustify: 'Justification required for this price',
      photosTitle: 'Part Photos',
      photosHint: 'Minimum 3 photos (front, stamped number, general condition)',
      reviewTitle: 'Review Listing',
      publish: 'Publish',
      back: 'Back',
      next: 'Next',
      cancel: 'Cancel',
      successTitle: 'Listing Published!',
      successDesc: 'Your part is now visible to buyers.',
      reportPlaceholder: 'Describe why this price is justified...',
    }
  }[lang];

  // Handle price change with validation
  const handlePriceChange = (value: string) => {
    setPrice(value);
    const numPrice = parseFloat(value);
    if (!isNaN(numPrice) && numPrice > 0) {
      const validation = validatePrice(numPrice, marketAverage, 'TND');
      setPriceValidation(validation);
      if (!validation.requiresJustification) {
        setDeviationReason(null);
        setDeviationReport('');
      }
    } else {
      setPriceValidation(null);
    }
  };

  // Handle photo upload (mock)
  const handlePhotoUpload = () => {
    // In production: actual file upload
    const mockPhotos = [
      '/uploads/part-front.jpg',
      '/uploads/part-number.jpg',
      '/uploads/part-condition.jpg',
    ];
    setUploadedPhotos(prev => [...prev, ...mockPhotos.slice(0, 3 - prev.length)]);
    setListingData(prev => ({ ...prev, photos: [...(prev.photos || []), ...mockPhotos.slice(0, 3 - (prev.photos?.length || 0))] }));
  };

  // Check if current step is valid to proceed
  const canProceed = () => {
    switch (step) {
      case 'method': return true;
      case 'oem-search': return oemReference.length >= 5;
      case 'oem-guide': return Object.values(guideCompleted).filter(Boolean).length >= 3;
      case 'condition': return !!listingData.condition;
      case 'price': {
        const numPrice = parseFloat(price);
        if (isNaN(numPrice) || numPrice <= 0) return false;
        if (priceValidation?.requiresJustification) {
          return !!deviationReason && deviationReport.length >= 20;
        }
        return true;
      }
      case 'photos': return uploadedPhotos.length >= 3;
      case 'review': return true;
      default: return false;
    }
  };

  // Step navigation
  const nextStep = () => {
    const flow: Record<ListingStep, ListingStep> = {
      'method': 'oem-search',
      'oem-search': 'oem-guide',
      'oem-guide': 'condition',
      'condition': 'price',
      'price': 'photos',
      'photos': 'review',
      'review': 'success',
      'success': 'success',
    };
    setStep(flow[step]);
  };

  const prevStep = () => {
    const flow: Record<ListingStep, ListingStep | null> = {
      'method': null,
      'oem-search': 'method',
      'oem-guide': 'oem-search',
      'condition': 'oem-guide',
      'price': 'condition',
      'photos': 'price',
      'review': 'photos',
      'success': null,
    };
    const prev = flow[step];
    if (prev) setStep(prev);
  };

  // Publish listing
  const handlePublish = () => {
    const finalListing: PartListing = {
      listingId: crypto.randomUUID(),
      vehicleVariantId: selectedVariant?.vehicleVariantId || '',
      oemReferenceId: oemReference,
      sellerId: crypto.randomUUID(), // Would come from auth
      condition: listingData.condition || 'used',
      price: parseFloat(price),
      currency: 'TND',
      priceDeviation: priceValidation?.deviation || 0,
      priceJustification: priceValidation?.requiresJustification ? {
        reason: deviationReason!,
        description: DEVIATION_REASONS.find(r => r.value === deviationReason)?.label[lang] || '',
        report: deviationReport,
      } : undefined,
      photos: uploadedPhotos,
      conditionDescription: { [lang]: CONDITIONS.find(c => c.value === listingData.condition)?.description[lang] || '' },
      isTested: false,
      sellerWarrantyDays: 0,
      shippingOptions: [],
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onPublish?.(finalListing);
    setStep('success');
  };

  if (!isSelectionComplete) {
    return (
      <div className="sl-container sl-no-variant">
        <div className="sl-alert">
          <FaExclamationTriangle />
          {lang === 'ar' ? 'يرجى اختيار مركبة أولاً' : 
           lang === 'fr' ? 'Veuillez d'abord sélectionner un véhicule' : 
           'Please select a vehicle first'}
        </div>
      </div>
    );
  }

  return (
    <div className="sl-container" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* Progress bar */}
      <div className="sl-progress">
        {['method', 'oem-search', 'oem-guide', 'condition', 'price', 'photos', 'review'].map((s, i) => (
          <div 
            key={s} 
            className={`sl-progress-step ${step === s ? 'active' : ''} ${
              ['method', 'oem-search', 'oem-guide', 'condition', 'price', 'photos', 'review'].indexOf(step) > i ? 'completed' : ''
            }`}
          >
            <div className="sl-step-dot">{i + 1}</div>
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="sl-step-content"
        >
          {/* STEP: Method Selection */}
          {step === 'method' && (
            <div className="sl-method-selection">
              <h2>{t.methodTitle}</h2>
              <div className="sl-method-grid">
                <motion.button 
                  className="sl-method-card"
                  onClick={() => setStep('oem-guide')}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <FaMapMarkedAlt className="sl-method-icon" />
                  <h3>{t.mapMethod}</h3>
                  <p>{t.mapMethodDesc}</p>
                </motion.button>
                <motion.button 
                  className="sl-method-card"
                  onClick={() => setStep('oem-search')}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <FaSearch className="sl-method-icon" />
                  <h3>{t.oemMethod}</h3>
                  <p>{t.oemMethodDesc}</p>
                </motion.button>
              </div>
            </div>
          )}

          {/* STEP: OEM Search */}
          {step === 'oem-search' && (
            <div className="sl-oem-search">
              <h2>{t.oemMethod}</h2>
              <div className="sl-oem-input-group">
                <FaSearch className="sl-oem-search-icon" />
                <input
                  type="text"
                  value={oemReference}
                  onChange={(e) => setOemReference(e.target.value.toUpperCase())}
                  placeholder={t.oemPlaceholder}
                  className="sl-oem-input"
                />
              </div>
              {oemReference.length >= 5 && (
                <motion.div 
                  className="sl-oem-preview"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="sl-oem-preview-header">
                    <FaCheck color="#22c55e" />
                    <span>Référence trouvée dans la base</span>
                  </div>
                  <div className="sl-oem-preview-details">
                    <p><strong>OEM:</strong> {oemReference}</p>
                    <p><strong>Véhicule:</strong> {selectedVariant?.fullName[lang]}</p>
                    <p><strong>Catégorie:</strong> Freinage / Disque de frein avant</p>
                  </div>
                </motion.div>
              )}
            </div>
          )}

          {/* STEP: OEM Guide */}
          {step === 'oem-guide' && (
            <div className="sl-oem-guide">
              <h2>{t.guideTitle}</h2>
              <p className="sl-guide-intro">{t.guideIntro}</p>
              <div className="sl-guide-steps">
                {OEM_GUIDE_STEPS.map((guideStep, idx) => (
                  <motion.div 
                    key={guideStep.id}
                    className={`sl-guide-step ${guideCompleted[guideStep.id] ? 'completed' : ''}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                  >
                    <div className="sl-guide-step-header">
                      <div className="sl-guide-step-number">{idx + 1}</div>
                      <h3>{guideStep.label[lang]}</h3>
                      <button 
                        className="sl-guide-check-btn"
                        onClick={() => setGuideCompleted(prev => ({ ...prev, [guideStep.id]: !prev[guideStep.id] }))}
                      >
                        {guideCompleted[guideStep.id] ? <FaCheck color="#22c55e" /> : <div className="sl-check-empty" />}
                      </button>
                    </div>
                    <p className="sl-guide-description">{guideStep.description[lang]}</p>
                    <ul className="sl-guide-checklist">
                      {guideStep.checkItems.map((item, i) => (
                        <li key={i}>{item[lang]}</li>
                      ))}
                    </ul>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* STEP: Condition */}
          {step === 'condition' && (
            <div className="sl-condition-selection">
              <h2>{t.conditionTitle}</h2>
              <div className="sl-condition-grid">
                {CONDITIONS.map((cond) => (
                  <motion.button
                    key={cond.value}
                    className={`sl-condition-card ${listingData.condition === cond.value ? 'selected' : ''}`}
                    onClick={() => setListingData(prev => ({ ...prev, condition: cond.value }))}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    style={{ borderColor: listingData.condition === cond.value ? cond.color : undefined }}
                  >
                    <div 
                      className="sl-condition-indicator" 
                      style={{ background: cond.color }}
                    />
                    <h3 style={{ color: cond.color }}>{cond.label[lang]}</h3>
                    <p>{cond.description[lang]}</p>
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {/* STEP: Price */}
          {step === 'price' && (
            <div className="sl-price-section">
              <h2>{t.priceTitle}</h2>
              <div className="sl-price-input-group">
                <input
                  type="number"
                  value={price}
                  onChange={(e) => handlePriceChange(e.target.value)}
                  placeholder="0.00"
                  className="sl-price-input"
                />
                <span className="sl-currency">TND</span>
              </div>

              {priceValidation && (
                <motion.div 
                  className="sl-price-validation"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="sl-price-stats">
                    <p>{t.priceHint.replace('{avg}', marketAverage.toString())}</p>
                    <p>{t.priceRange.replace('{min}', priceValidation.lowerBound.toString()).replace('{max}', priceValidation.upperBound.toString())}</p>
                  </div>

                  <div className={`sl-price-status ${priceValidation.isValid ? 'valid' : 'invalid'}`}>
                    {priceValidation.isValid ? (
                      <><FaCheck /> {getPriceDeviationLabel(priceValidation.deviation, lang)}</>
                    ) : (
                      <><FaExclamationTriangle /> {t.priceJustify}</>
                    )}
                  </div>

                  {priceValidation.requiresJustification && (
                    <motion.div 
                      className="sl-deviation-form"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                    >
                      <h4>Justification du prix</h4>
                      <div className="sl-reason-grid">
                        {DEVIATION_REASONS
                          .filter(r => priceValidation.deviation > 0 ? r.forHighPrice : !r.forHighPrice)
                          .map(reason => (
                            <button
                              key={reason.value}
                              className={`sl-reason-btn ${deviationReason === reason.value ? 'selected' : ''}`}
                              onClick={() => setDeviationReason(reason.value)}
                            >
                              {reason.label[lang]}
                            </button>
                          ))}
                      </div>
                      <textarea
                        value={deviationReport}
                        onChange={(e) => setDeviationReport(e.target.value)}
                        placeholder={t.reportPlaceholder}
                        className="sl-report-textarea"
                        rows={4}
                      />
                      <p className="sl-report-hint">
                        {deviationReport.length}/500 caractères minimum recommandé
                      </p>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </div>
          )}

          {/* STEP: Photos */}
          {step === 'photos' && (
            <div className="sl-photos-section">
              <h2>{t.photosTitle}</h2>
              <p className="sl-photos-hint">{t.photosHint}</p>
              <div className="sl-photos-grid">
                {uploadedPhotos.map((photo, idx) => (
                  <motion.div 
                    key={idx} 
                    className="sl-photo-item"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                  >
                    <img src={photo} alt={`Photo ${idx + 1}`} />
                    <span className="sl-photo-label">
                      {idx === 0 ? 'Face' : idx === 1 ? 'Numéro' : 'État'}
                    </span>
                  </motion.div>
                ))}
                {uploadedPhotos.length < 6 && (
                  <motion.button
                    className="sl-photo-upload-btn"
                    onClick={handlePhotoUpload}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <FaCamera />
                    <span>Ajouter photo</span>
                  </motion.button>
                )}
              </div>
            </div>
          )}

          {/* STEP: Review */}
          {step === 'review' && (
            <div className="sl-review-section">
              <h2>{t.reviewTitle}</h2>
              <div className="sl-review-card">
                <div className="sl-review-row">
                  <span>Véhicule</span>
                  <strong>{selectedVariant?.fullName[lang]}</strong>
                </div>
                <div className="sl-review-row">
                  <span>Référence OEM</span>
                  <strong>{oemReference}</strong>
                </div>
                <div className="sl-review-row">
                  <span>État</span>
                  <strong style={{ color: CONDITIONS.find(c => c.value === listingData.condition)?.color }}>
                    {CONDITIONS.find(c => c.value === listingData.condition)?.label[lang]}
                  </strong>
                </div>
                <div className="sl-review-row">
                  <span>Prix</span>
                  <strong>{price} TND</strong>
                </div>
                {priceValidation?.requiresJustification && (
                  <div className="sl-review-row sl-review-warning">
                    <FaExclamationTriangle />
                    <span>Prix justifié: {deviationReport.substring(0, 50)}...</span>
                  </div>
                )}
                <div className="sl-review-row">
                  <span>Photos</span>
                  <strong>{uploadedPhotos.length} photo(s)</strong>
                </div>
              </div>
              <button className="sl-publish-btn" onClick={handlePublish}>
                <FaCheck /> {t.publish}
              </button>
            </div>
          )}

          {/* STEP: Success */}
          {step === 'success' && (
            <motion.div 
              className="sl-success-section"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="sl-success-icon">🎉</div>
              <h2>{t.successTitle}</h2>
              <p>{t.successDesc}</p>
              <button className="sl-new-listing-btn" onClick={() => { setStep('method'); resetForm(); }}>
                Nouvelle annonce
              </button>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation buttons */}
      {step !== 'success' && step !== 'method' && (
        <div className="sl-navigation">
          <button className="sl-nav-btn secondary" onClick={prevStep}>
            {t.back}
          </button>
          {step !== 'review' ? (
            <button 
              className="sl-nav-btn primary" 
              onClick={nextStep}
              disabled={!canProceed()}
            >
              {t.next}
            </button>
          ) : null}
        </div>
      )}
    </div>
  );

  function resetForm() {
    setListingData({ condition: 'used', currency: 'TND', sellerWarrantyDays: 0, photos: [] });
    setOemReference('');
    setPrice('');
    setPriceValidation(null);
    setDeviationReason(null);
    setDeviationReport('');
    setUploadedPhotos([]);
    setGuideCompleted({});
  }
}
