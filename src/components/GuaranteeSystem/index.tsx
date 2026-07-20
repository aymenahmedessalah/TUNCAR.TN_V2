/**
 * @fileoverview TUNCAR.TN 14-Day Guarantee System
 * 
 * Buyer protection with unboxing video upload, questionnaire,
 * 24h OEM verification window, and visual timeline tracking.
 * 
 * @module components/GuaranteeSystem
 * @version 2.0.0
 */

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import type { GuaranteeClaim, GuaranteeQuestionnaire, OEMVerification, ClaimTimelineEntry, OrderStatus } from '../../types/order';
import type { UUID, Language } from '../../types/vehicle';
import { FaVideo, FaCheckCircle, FaExclamationTriangle, FaClock, FaUpload, FaShieldAlt, FaBoxOpen, FaQuestionCircle } from 'react-icons/fa';
import './GuaranteeSystem.css';

/** Guarantee flow steps */
type GuaranteeStep = 'overview' | 'video-upload' | 'questionnaire' | 'oem-verify' | 'timeline' | 'resolved';

/** Mock order data for demonstration */
interface GuaranteeOrder {
  orderId: UUID;
  status: OrderStatus;
  deliveryDate: string;
  guaranteeExpiry: string;
  items: Array<{
    oemPartNumber: string;
    partName: Record<Language, string>;
    sellerName: string;
    price: number;
  }>;
}

interface GuaranteeSystemProps {
  /** The order to claim guarantee for */
  order: GuaranteeOrder;
  /** Existing claim (if already started) */
  existingClaim?: GuaranteeClaim;
  /** Callback when claim is submitted */
  onSubmitClaim?: (claim: GuaranteeClaim) => void;
  /** Callback when claim is resolved */
  onResolve?: (claimId: UUID, accepted: boolean) => void;
}

/**
 * GuaranteeSystem Component
 * 
 * Complete 14-day guarantee flow:
 * 1. Overview - Show order details and guarantee status
 * 2. Video Upload - Unboxing video with instructions
 * 3. Questionnaire - Structured questions about package/part condition
 * 4. OEM Verification - 24h window to confirm correct OEM
 * 5. Timeline - Visual status tracker for buyer & seller
 * 6. Resolution - Final outcome (refund/reject)
 * 
 * @param props - Component props
 * @returns React component
 */
export default function GuaranteeSystem({ order, existingClaim, onSubmitClaim, onResolve }: GuaranteeSystemProps) {
  const { lang } = useLanguage();

  const [step, setStep] = useState<GuaranteeStep>(existingClaim ? 'timeline' : 'overview');
  const [claim, setClaim] = useState<Partial<GuaranteeClaim>>(existingClaim || {
    claimId: crypto.randomUUID(),
    orderId: order.orderId,
    status: 'not-claimed',
    unboxingVideoUrl: null,
    videoUploadedAt: null,
    questionnaire: {
      packageDamaged: false,
      hasPersonalInfo: false,
      oemMatch: true,
      conditionMatch: true,
    },
    oemVerification: null,
    adminNotes: null,
    refundAmount: null,
    claimTimeline: [{
      event: 'claim-created',
      timestamp: new Date().toISOString(),
      description: 'Demande de garantie initiée',
      actor: 'buyer',
    }],
    createdAt: new Date().toISOString(),
    resolvedAt: null,
  });
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [questionnaire, setQuestionnaire] = useState<GuaranteeQuestionnaire>(
    existingClaim?.questionnaire || {
      packageDamaged: false,
      hasPersonalInfo: false,
      oemMatch: true,
      conditionMatch: true,
    }
  );
  const [oemConfirmed, setOemConfirmed] = useState<boolean | null>(null);
  const [additionalComments, setAdditionalComments] = useState('');

  const t = {
    fr: {
      title: 'Garantie 14 Jours',
      overviewTitle: 'Protection Acheteur',
      overviewDesc: 'Vous avez 14 jours après réception pour signaler un problème.',
      daysRemaining: 'jours restants',
      expired: 'Garantie expirée',
      videoTitle: 'Vidéo de Déballage',
      videoDesc: 'Filmez l'ouverture du colis en continu, sans coupures.',
      videoRequirements: [
        'Montrer l'emballage intact avant ouverture',
        'Filmer le déballage en continu (pas de coupures)',
        'Montrer la pièce sous tous les angles',
        'Vérifier le numéro OEM gravé',
        'Montrer l'état général de la pièce',
      ],
      uploadBtn: 'Télécharger la vidéo',
      uploading: 'Téléchargement...',
      questionnaireTitle: 'Questionnaire',
      qPackage: 'Le colis était-il endommagé à l'arrivée ?',
      qPersonal: 'Le vendeur a-t-il inclus des informations personnelles ?',
      qOEM: 'La pièce correspond-elle à la référence OEM commandée ?',
      qCondition: 'L'état de la pièce correspond-il à la description ?',
      yes: 'Oui',
      no: 'Non',
      commentsPlaceholder: 'Commentaires additionnels...',
      oemVerifyTitle: 'Vérification OEM',
      oemVerifyDesc: 'Vous avez 24 heures pour confirmer que la pièce reçue est bien la bonne référence OEM.',
      oemConfirm: 'Je confirme que c'est la bonne pièce',
      oemReject: 'Ce n'est pas la bonne pièce',
      oemDeadline: 'Délai de confirmation',
      timelineTitle: 'Suivi de la Garantie',
      timelineSteps: [
        { id: 'claim-created', label: 'Demande créée', icon: '📝' },
        { id: 'video-uploaded', label: 'Vidéo reçue', icon: '🎥' },
        { id: 'under-review', label: 'En cours d'examen', icon: '🔍' },
        { id: 'oem-verified', label: 'OEM vérifié', icon: '✅' },
        { id: 'resolved', label: 'Résolu', icon: '🏁' },
      ],
      resolvedTitle: 'Garantie Résolue',
      refundIssued: 'Remboursement accordé',
      refundAmount: 'Montant remboursé',
      claimRejected: 'Demande rejetée',
      backToOrders: 'Retour aux commandes',
      submit: 'Soumettre',
      next: 'Suivant',
      prev: 'Précédent',
    },
    ar: {
      title: 'ضمان 14 يوماً',
      overviewTitle: 'حماية المشتري',
      overviewDesc: 'لديك 14 يوماً بعد الاستلام للإبلاغ عن مشكلة.',
      daysRemaining: 'أيام متبقية',
      expired: 'انتهى الضمان',
      videoTitle: 'فيديو فتح الطرد',
      videoDesc: 'صور فتح الطرد بشكل مستمر، بدون قص.',
      videoRequirements: [
        'أظهر التغليف سليماً قبل الفتح',
        'صور الفتح بشكل مستمر (بدون قص)',
        'أظهر القطعة من جميع الزوايا',
        'تحقق من رقم OEM المحفور',
        'أظهر الحالة العامة للقطعة',
      ],
      uploadBtn: 'رفع الفيديو',
      uploading: 'جاري الرفع...',
      questionnaireTitle: 'استبيان',
      qPackage: 'هل كان الطرد تالفاً عند الوصول؟',
      qPersonal: 'هل أدرج البائع معلومات شخصية؟',
      qOEM: 'هل تطابق القطعة رقم OEM المطلوب؟',
      qCondition: 'هل تطابق حالة القطعة الوصف؟',
      yes: 'نعم',
      no: 'لا',
      commentsPlaceholder: 'تعليقات إضافية...',
      oemVerifyTitle: 'التحقق من OEM',
      oemVerifyDesc: 'لديك 24 ساعة للتأكد من أن القطعة المستلمة هي الرقم OEM الصحيح.',
      oemConfirm: 'أؤكد أن هذه القطعة الصحيحة',
      oemReject: 'هذه ليست القطعة الصحيحة',
      oemDeadline: 'مهلة التأكيد',
      timelineTitle: 'متابعة الضمان',
      timelineSteps: [
        { id: 'claim-created', label: 'تم إنشاء الطلب', icon: '📝' },
        { id: 'video-uploaded', label: 'تم استلام الفيديو', icon: '🎥' },
        { id: 'under-review', label: 'قيد المراجعة', icon: '🔍' },
        { id: 'oem-verified', label: 'تم التحقق', icon: '✅' },
        { id: 'resolved', label: 'تم الحل', icon: '🏁' },
      ],
      resolvedTitle: 'تم حل الضمان',
      refundIssued: 'تم منح استرداد',
      refundAmount: 'المبلغ المسترد',
      claimRejected: 'تم رفض الطلب',
      backToOrders: 'العودة للطلبات',
      submit: 'إرسال',
      next: 'التالي',
      prev: 'السابق',
    },
    en: {
      title: '14-Day Guarantee',
      overviewTitle: 'Buyer Protection',
      overviewDesc: 'You have 14 days after delivery to report an issue.',
      daysRemaining: 'days remaining',
      expired: 'Guarantee expired',
      videoTitle: 'Unboxing Video',
      videoDesc: 'Film the package opening continuously, without cuts.',
      videoRequirements: [
        'Show intact packaging before opening',
        'Film unboxing continuously (no cuts)',
        'Show the part from all angles',
        'Verify the stamped OEM number',
        'Show the general condition of the part',
      ],
      uploadBtn: 'Upload Video',
      uploading: 'Uploading...',
      questionnaireTitle: 'Questionnaire',
      qPackage: 'Was the package damaged upon arrival?',
      qPersonal: 'Did the seller include personal information?',
      qOEM: 'Does the part match the ordered OEM reference?',
      qCondition: 'Does the part condition match the description?',
      yes: 'Yes',
      no: 'No',
      commentsPlaceholder: 'Additional comments...',
      oemVerifyTitle: 'OEM Verification',
      oemVerifyDesc: 'You have 24 hours to confirm the received part is the correct OEM reference.',
      oemConfirm: 'I confirm this is the correct part',
      oemReject: 'This is not the correct part',
      oemDeadline: 'Confirmation deadline',
      timelineTitle: 'Guarantee Tracking',
      timelineSteps: [
        { id: 'claim-created', label: 'Claim created', icon: '📝' },
        { id: 'video-uploaded', label: 'Video received', icon: '🎥' },
        { id: 'under-review', label: 'Under review', icon: '🔍' },
        { id: 'oem-verified', label: 'OEM verified', icon: '✅' },
        { id: 'resolved', label: 'Resolved', icon: '🏁' },
      ],
      resolvedTitle: 'Guarantee Resolved',
      refundIssued: 'Refund granted',
      refundAmount: 'Refund amount',
      claimRejected: 'Claim rejected',
      backToOrders: 'Back to orders',
      submit: 'Submit',
      next: 'Next',
      prev: 'Previous',
    }
  }[lang];

  // Calculate days remaining
  const daysRemaining = Math.max(0, Math.ceil(
    (new Date(order.guaranteeExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  ));

  // Handle video upload (mock)
  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setVideoFile(file);
      // Simulate upload progress
      let progress = 0;
      const interval = setInterval(() => {
        progress += 10;
        setUploadProgress(progress);
        if (progress >= 100) {
          clearInterval(interval);
          setClaim(prev => ({
            ...prev,
            unboxingVideoUrl: URL.createObjectURL(file),
            videoUploadedAt: new Date().toISOString(),
            status: 'video-uploaded',
            claimTimeline: [
              ...(prev.claimTimeline || []),
              {
                event: 'video-uploaded',
                timestamp: new Date().toISOString(),
                description: 'Vidéo de déballage téléchargée',
                actor: 'buyer',
              }
            ]
          }));
        }
      }, 200);
    }
  };

  // Handle questionnaire submission
  const handleQuestionnaireSubmit = () => {
    const updatedClaim = {
      ...claim,
      questionnaire,
      status: 'under-review',
      claimTimeline: [
        ...(claim.claimTimeline || []),
        {
          event: 'questionnaire-submitted',
          timestamp: new Date().toISOString(),
          description: 'Questionnaire soumis',
          actor: 'buyer',
        }
      ]
    };
    setClaim(updatedClaim);
    setStep('oem-verify');
  };

  // Handle OEM verification
  const handleOEMVerification = (confirmed: boolean) => {
    setOemConfirmed(confirmed);
    const verification: OEMVerification = {
      verifiedBy: 'buyer',
      verifiedAt: new Date().toISOString(),
      isCorrectOEM: confirmed,
      notes: confirmed ? 'Buyer confirmed correct OEM' : 'Buyer rejected OEM match',
      confirmationDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      buyerConfirmed: confirmed,
      buyerConfirmedAt: new Date().toISOString(),
    };

    setClaim(prev => ({
      ...prev,
      oemVerification: verification,
      status: confirmed ? 'oem-verified' : 'guarantee-claimed',
      claimTimeline: [
        ...(prev.claimTimeline || []),
        {
          event: confirmed ? 'oem-confirmed' : 'oem-rejected',
          timestamp: new Date().toISOString(),
          description: confirmed ? 'OEM confirmé par acheteur' : 'OEM rejeté par acheteur',
          actor: 'buyer',
        }
      ]
    }));

    setStep('timeline');
    onSubmitClaim?.(claim as GuaranteeClaim);
  };

  // Get current timeline step index
  const getTimelineIndex = () => {
    const statusMap: Record<string, number> = {
      'not-claimed': 0,
      'video-uploaded': 1,
      'under-review': 2,
      'oem-verified': 3,
      'accepted': 4,
      'rejected': 4,
      'refund-issued': 4,
    };
    return statusMap[claim.status || 'not-claimed'] || 0;
  };

  // Render overview step
  const renderOverview = () => (
    <div className="gs-overview">
      <div className="gs-shield-icon">
        <FaShieldAlt />
      </div>
      <h2>{t.overviewTitle}</h2>
      <p>{t.overviewDesc}</p>

      <div className="gs-order-card">
        <div className="gs-order-header">
          <FaBoxOpen />
          <span>Commande #{order.orderId.substring(0, 8)}</span>
        </div>
        <div className="gs-order-items">
          {order.items.map((item, idx) => (
            <div key={idx} className="gs-order-item">
              <span>{item.partName[lang]}</span>
              <strong>{item.price} TND</strong>
            </div>
          ))}
        </div>
      </div>

      <div className={`gs-countdown ${daysRemaining <= 3 ? 'urgent' : ''}`}>
        <FaClock />
        <div>
          <span className="gs-countdown-number">{daysRemaining}</span>
          <span className="gs-countdown-label">
            {daysRemaining > 0 ? t.daysRemaining : t.expired}
          </span>
        </div>
      </div>

      {daysRemaining > 0 && (
        <motion.button
          className="gs-action-btn"
          onClick={() => setStep('video-upload')}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
        >
          <FaVideo /> {t.videoTitle}
        </motion.button>
      )}
    </div>
  );

  // Render video upload step
  const renderVideoUpload = () => (
    <div className="gs-video-upload">
      <h2>{t.videoTitle}</h2>
      <p>{t.videoDesc}</p>

      <div className="gs-requirements">
        <h4>Instructions:</h4>
        <ul>
          {t.videoRequirements.map((req, idx) => (
            <li key={idx}><FaCheckCircle /> {req}</li>
          ))}
        </ul>
      </div>

      <div className="gs-upload-area">
        {videoFile ? (
          <div className="gs-upload-progress">
            <div className="gs-progress-ring">
              <svg viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
                <circle 
                  cx="50" cy="50" r="45" fill="none" 
                  stroke="var(--cyber-blue, #00f2fe)" 
                  strokeWidth="8"
                  strokeDasharray={`${uploadProgress * 2.83} 283`}
                  strokeLinecap="round"
                  transform="rotate(-90 50 50)"
                />
              </svg>
              <span>{uploadProgress}%</span>
            </div>
            <p>{uploadProgress < 100 ? t.uploading : 'Téléchargement terminé!'}</p>
          </div>
        ) : (
          <label className="gs-upload-label">
            <FaUpload />
            <span>{t.uploadBtn}</span>
            <input type="file" accept="video/*" onChange={handleVideoUpload} hidden />
          </label>
        )}
      </div>

      {claim.unboxingVideoUrl && (
        <motion.button
          className="gs-action-btn"
          onClick={() => setStep('questionnaire')}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {t.next}
        </motion.button>
      )}
    </div>
  );

  // Render questionnaire step
  const renderQuestionnaire = () => (
    <div className="gs-questionnaire">
      <h2>{t.questionnaireTitle}</h2>

      <div className="gs-question-list">
        {[
          { key: 'packageDamaged', label: t.qPackage, icon: FaBoxOpen },
          { key: 'hasPersonalInfo', label: t.qPersonal, icon: FaQuestionCircle },
          { key: 'oemMatch', label: t.qOEM, icon: FaCheckCircle },
          { key: 'conditionMatch', label: t.qCondition, icon: FaShieldAlt },
        ].map((q) => (
          <div key={q.key} className="gs-question-item">
            <div className="gs-question-header">
              <q.icon />
              <span>{q.label}</span>
            </div>
            <div className="gs-question-options">
              <button
                className={questionnaire[q.key as keyof GuaranteeQuestionnaire] === true ? 'selected yes' : ''}
                onClick={() => setQuestionnaire(prev => ({ ...prev, [q.key]: true }))}
              >
                {t.yes}
              </button>
              <button
                className={questionnaire[q.key as keyof GuaranteeQuestionnaire] === false ? 'selected no' : ''}
                onClick={() => setQuestionnaire(prev => ({ ...prev, [q.key]: false }))}
              >
                {t.no}
              </button>
            </div>
            {q.key === 'packageDamaged' && questionnaire.packageDamaged && (
              <textarea
                placeholder="Décrivez les dommages..."
                value={questionnaire.packageDamageDescription || ''}
                onChange={(e) => setQuestionnaire(prev => ({ ...prev, packageDamageDescription: e.target.value }))}
                className="gs-question-detail"
              />
            )}
            {q.key === 'hasPersonalInfo' && questionnaire.hasPersonalInfo && (
              <textarea
                placeholder="Décrivez les informations trouvées..."
                value={questionnaire.personalInfoDetails || ''}
                onChange={(e) => setQuestionnaire(prev => ({ ...prev, personalInfoDetails: e.target.value }))}
                className="gs-question-detail"
              />
            )}
            {q.key === 'oemMatch' && !questionnaire.oemMatch && (
              <textarea
                placeholder="Expliquez la différence..."
                value={questionnaire.oemMismatchDetails || ''}
                onChange={(e) => setQuestionnaire(prev => ({ ...prev, oemMismatchDetails: e.target.value }))}
                className="gs-question-detail"
              />
            )}
            {q.key === 'conditionMatch' && !questionnaire.conditionMatch && (
              <textarea
                placeholder="Décrivez la différence d'état..."
                value={questionnaire.conditionMismatchDetails || ''}
                onChange={(e) => setQuestionnaire(prev => ({ ...prev, conditionMismatchDetails: e.target.value }))}
                className="gs-question-detail"
              />
            )}
          </div>
        ))}
      </div>

      <textarea
        value={additionalComments}
        onChange={(e) => setAdditionalComments(e.target.value)}
        placeholder={t.commentsPlaceholder}
        className="gs-comments"
        rows={4}
      />

      <div className="gs-nav-buttons">
        <button className="gs-nav-btn secondary" onClick={() => setStep('video-upload')}>
          {t.prev}
        </button>
        <button className="gs-nav-btn primary" onClick={handleQuestionnaireSubmit}>
          {t.submit}
        </button>
      </div>
    </div>
  );

  // Render OEM verification step
  const renderOEMVerify = () => (
    <div className="gs-oem-verify">
      <h2>{t.oemVerifyTitle}</h2>
      <p>{t.oemVerifyDesc}</p>

      <div className="gs-oem-countdown">
        <FaClock />
        <div>
          <span className="gs-oem-deadline-label">{t.oemDeadline}</span>
          <span className="gs-oem-deadline-time">23:59:59</span>
        </div>
      </div>

      <div className="gs-oem-actions">
        <motion.button
          className="gs-oem-btn confirm"
          onClick={() => handleOEMVerification(true)}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
        >
          <FaCheckCircle /> {t.oemConfirm}
        </motion.button>
        <motion.button
          className="gs-oem-btn reject"
          onClick={() => handleOEMVerification(false)}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
        >
          <FaExclamationTriangle /> {t.oemReject}
        </motion.button>
      </div>
    </div>
  );

  // Render timeline step
  const renderTimeline = () => {
    const currentIndex = getTimelineIndex();

    return (
      <div className="gs-timeline">
        <h2>{t.timelineTitle}</h2>

        <div className="gs-timeline-track">
          {t.timelineSteps.map((stepItem, idx) => (
            <div 
              key={stepItem.id} 
              className={`gs-timeline-node ${idx <= currentIndex ? 'completed' : ''} ${idx === currentIndex ? 'current' : ''}`}
            >
              <div className="gs-timeline-dot">
                {idx < currentIndex ? <FaCheckCircle /> : <span>{stepItem.icon}</span>}
              </div>
              <span className="gs-timeline-label">{stepItem.label}</span>
              {idx === currentIndex && (
                <motion.div 
                  className="gs-timeline-pulse"
                  animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                />
              )}
            </div>
          ))}
        </div>

        <div className="gs-timeline-details">
          <h4>Historique</h4>
          {claim.claimTimeline?.map((entry, idx) => (
            <div key={idx} className="gs-timeline-entry">
              <span className="gs-timeline-time">
                {new Date(entry.timestamp).toLocaleDateString()}
              </span>
              <span className="gs-timeline-event">{entry.description}</span>
              <span className={`gs-timeline-actor ${entry.actor}`}>{entry.actor}</span>
            </div>
          ))}
        </div>

        {claim.status === 'accepted' && (
          <div className="gs-resolution accepted">
            <FaCheckCircle color="#22c55e" />
            <div>
              <h3>{t.refundIssued}</h3>
              <p>{t.refundAmount}: {claim.refundAmount} TND</p>
            </div>
          </div>
        )}

        {claim.status === 'rejected' && (
          <div className="gs-resolution rejected">
            <FaExclamationTriangle color="#ef4444" />
            <div>
              <h3>{t.claimRejected}</h3>
              <p>{claim.adminNotes}</p>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="gs-container" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="gs-header">
        <FaShieldAlt className="gs-header-icon" />
        <h1>{t.title}</h1>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="gs-content"
        >
          {step === 'overview' && renderOverview()}
          {step === 'video-upload' && renderVideoUpload()}
          {step === 'questionnaire' && renderQuestionnaire()}
          {step === 'oem-verify' && renderOEMVerify()}
          {step === 'timeline' && renderTimeline()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
