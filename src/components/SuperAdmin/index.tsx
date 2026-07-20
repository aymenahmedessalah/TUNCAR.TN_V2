/**
 * @fileoverview TUNCAR.TN SuperAdmin Dashboard
 * 
 * Complete management interface with real-time indicators,
 * employee monitoring, client tracking, shipping status,
 * and system alerts.
 * 
 * @module components/SuperAdmin
 * @version 2.0.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import type { PlatformStats, Employee, SystemAlert, ClientProfile, ShippingTracking } from '../../types/order';
import type { UUID, Currency } from '../../types/vehicle';
import { 
  FaUsers, FaBox, FaShoppingCart, FaExclamationTriangle, FaCheckCircle, 
  FaClock, FaDollarSign, FaChartLine, FaTruck, FaUserShield,
  FaSignal, FaEye, FaEyeSlash, FaSearch, FaFilter
} from 'react-icons/fa';
import './SuperAdmin.css';

/** Dashboard view tabs */
type AdminTab = 'overview' | 'employees' | 'clients' | 'orders' | 'shipping' | 'alerts' | 'analytics';

interface SuperAdminProps {
  /** Initial stats data */
  initialStats?: PlatformStats;
}

/**
 * SuperAdmin Dashboard Component
 * 
 * Full management interface controlling all platform operations:
 * - Overview: Platform-wide KPIs and revenue
 * - Employees: Online status, ticket assignments, permissions
 * - Clients: Risk profiles, verification status, spending
 * - Orders: Real-time order flow and status
 * - Shipping: Live tracking across all carriers
 * - Alerts: Critical/warning/info system notifications
 * - Analytics: Charts and trends
 * 
 * @param props - Component props
 * @returns React component
 */
export default function SuperAdmin({ initialStats }: SuperAdminProps) {
  const { lang } = useLanguage();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<PlatformStats>(initialStats || {
    totalUsers: 1247,
    activeBuyers: 892,
    activeSellers: 355,
    totalListings: 4521,
    activeListings: 3890,
    totalOrders: 1234,
    pendingOrders: 45,
    completedOrders: 1120,
    guaranteeClaims: 23,
    pendingGuaranteeClaims: 8,
    averageOrderValue: 145.50,
    platformRevenue: 8920.75,
    currency: 'TND',
  });

  // Mock employee data
  const [employees] = useState<Employee[]>([
    { employeeId: 'emp-1', name: 'Ahmed Ben Ali', email: 'ahmed@tuncar.tn', role: 'superadmin', department: 'Management', isOnline: true, lastActive: new Date().toISOString(), permissions: ['*'], assignedTickets: 0, resolvedTickets: 156 },
    { employeeId: 'emp-2', name: 'Sarra Khelifi', email: 'sarra@tuncar.tn', role: 'admin', department: 'Support', isOnline: true, lastActive: new Date().toISOString(), permissions: ['users.manage', 'orders.view', 'guarantee.review'], assignedTickets: 12, resolvedTickets: 89 },
    { employeeId: 'emp-3', name: 'Karim Masmoudi', email: 'karim@tuncar.tn', role: 'moderator', department: 'Listings', isOnline: false, lastActive: new Date(Date.now() - 3600000).toISOString(), permissions: ['listings.moderate', 'reports.view'], assignedTickets: 5, resolvedTickets: 234 },
    { employeeId: 'emp-4', name: 'Nadia Trabelsi', email: 'nadia@tuncar.tn', role: 'support', department: 'Customer Care', isOnline: true, lastActive: new Date().toISOString(), permissions: ['orders.view', 'guarantee.review'], assignedTickets: 8, resolvedTickets: 67 },
    { employeeId: 'emp-5', name: 'Mohamed Gharbi', email: 'mohamed@tuncar.tn', role: 'support', department: 'Customer Care', isOnline: false, lastActive: new Date(Date.now() - 7200000).toISOString(), permissions: ['orders.view'], assignedTickets: 3, resolvedTickets: 45 },
  ]);

  // Mock alerts
  const [alerts] = useState<SystemAlert[]>([
    { alertId: 'alert-1', severity: 'critical', category: 'guarantee', title: 'Garantie non résolue > 7 jours', description: 'Claim #G-8923 pending for 8 days', entityId: 'claim-8923', entityType: 'guarantee', isResolved: false, createdAt: new Date(Date.now() - 691200000).toISOString(), resolvedAt: null, resolvedBy: null },
    { alertId: 'alert-2', severity: 'warning', category: 'payment', title: 'Remboursement en attente', description: 'Refund #R-445 awaiting approval', entityId: 'refund-445', entityType: 'payment', isResolved: false, createdAt: new Date(Date.now() - 86400000).toISOString(), resolvedAt: null, resolvedBy: null },
    { alertId: 'alert-3', severity: 'info', category: 'listing', title: 'Nouvelle annonce signalée', description: 'Listing #L-2234 reported by user', entityId: 'listing-2234', entityType: 'listing', isResolved: true, createdAt: new Date(Date.now() - 172800000).toISOString(), resolvedAt: new Date(Date.now() - 86400000).toISOString(), resolvedBy: 'emp-2' },
    { alertId: 'alert-4', severity: 'critical', category: 'order', title: 'Commande non expédiée > 5 jours', description: 'Order #O-5567 seller not responding', entityId: 'order-5567', entityType: 'order', isResolved: false, createdAt: new Date(Date.now() - 432000000).toISOString(), resolvedAt: null, resolvedBy: null },
    { alertId: 'alert-5', severity: 'warning', category: 'user', title: 'Compte vendeur suspect', description: 'Seller S-889 has 3 rejected claims', entityId: 'seller-889', entityType: 'user', isResolved: false, createdAt: new Date(Date.now() - 259200000).toISOString(), resolvedAt: null, resolvedBy: null },
  ]);

  // Mock clients
  const [clients] = useState<ClientProfile[]>([
    { clientId: 'client-1', name: 'Amine Jaziri', email: 'amine@email.tn', phone: '+216 55 123 456', registrationDate: '2024-01-15', totalOrders: 12, totalSpent: 1840, activeGuarantees: 0, isVerified: true, riskLevel: 'low' },
    { clientId: 'client-2', name: 'Fatima Bouzid', email: 'fatima@email.tn', phone: '+216 98 765 432', registrationDate: '2024-03-20', totalOrders: 3, totalSpent: 420, activeGuarantees: 1, isVerified: true, riskLevel: 'low' },
    { clientId: 'client-3', name: 'Hassen Dridi', email: 'hassen@email.tn', phone: '+216 22 333 444', registrationDate: '2024-06-01', totalOrders: 8, totalSpent: 1200, activeGuarantees: 2, isVerified: false, riskLevel: 'medium' },
    { clientId: 'client-4', name: 'Leila Guesmi', email: 'leila@email.tn', phone: '+216 44 555 666', registrationDate: '2024-02-10', totalOrders: 25, totalSpent: 3560, activeGuarantees: 0, isVerified: true, riskLevel: 'low' },
    { clientId: 'client-5', name: 'Youssef Rekik', email: 'youssef@email.tn', phone: '+216 77 888 999', registrationDate: '2024-05-15', totalOrders: 2, totalSpent: 180, activeGuarantees: 1, isVerified: false, riskLevel: 'high' },
  ]);

  // Mock shipping
  const [shipments] = useState<ShippingTracking[]>([
    { trackingId: 'track-1', orderId: 'order-1', carrier: 'Tunisia Express', trackingNumber: 'TE-889234', status: 'in-transit', events: [{ timestamp: '2024-07-18T10:00:00Z', location: 'Tunis', status: 'picked-up', description: 'Colis récupéré' }], estimatedDelivery: '2024-07-22' },
    { trackingId: 'track-2', orderId: 'order-2', carrier: 'Aramex', trackingNumber: 'AR-445123', status: 'out-for-delivery', events: [{ timestamp: '2024-07-20T08:00:00Z', location: 'Sfax', status: 'out-for-delivery', description: 'En cours de livraison' }], estimatedDelivery: '2024-07-20' },
    { trackingId: 'track-3', orderId: 'order-3', carrier: 'Tunisia Express', trackingNumber: 'TE-990112', status: 'delivered', events: [{ timestamp: '2024-07-19T14:00:00Z', location: 'Sousse', status: 'delivered', description: 'Livré' }], estimatedDelivery: '2024-07-19' },
  ]);

  const t = {
    fr: {
      title: 'Tableau de Bord Admin',
      tabs: {
        overview: 'Vue d'ensemble',
        employees: 'Employés',
        clients: 'Clients',
        orders: 'Commandes',
        shipping: 'Livraisons',
        alerts: 'Alertes',
        analytics: 'Analytiques',
      },
      stats: {
        totalUsers: 'Utilisateurs',
        activeBuyers: 'Acheteurs',
        activeSellers: 'Vendeurs',
        totalListings: 'Annonces',
        activeListings: 'Actives',
        totalOrders: 'Commandes',
        pendingOrders: 'En attente',
        completedOrders: 'Terminées',
        guaranteeClaims: 'Garanties',
        pendingGuaranteeClaims: 'Non résolues',
        averageOrderValue: 'Panier moyen',
        platformRevenue: 'Revenus',
      },
      online: 'En ligne',
      offline: 'Hors ligne',
      tickets: 'tickets',
      resolved: 'résolus',
      risk: 'Risque',
      verified: 'Vérifié',
      notVerified: 'Non vérifié',
      search: 'Rechercher...',
      filter: 'Filtrer',
    },
    ar: {
      title: 'لوحة التحكم',
      tabs: {
        overview: 'نظرة عامة',
        employees: 'الموظفون',
        clients: 'العملاء',
        orders: 'الطلبات',
        shipping: 'الشحن',
        alerts: 'التنبيهات',
        analytics: 'التحليلات',
      },
      stats: {
        totalUsers: 'المستخدمون',
        activeBuyers: 'المشترون',
        activeSellers: 'البائعون',
        totalListings: 'الإعلانات',
        activeListings: 'النشطة',
        totalOrders: 'الطلبات',
        pendingOrders: 'معلقة',
        completedOrders: 'منتهية',
        guaranteeClaims: 'الضمانات',
        pendingGuaranteeClaims: 'غير محلولة',
        averageOrderValue: 'متوسط الطلب',
        platformRevenue: 'الإيرادات',
      },
      online: 'متصل',
      offline: 'غير متصل',
      tickets: 'تذاكر',
      resolved: 'محلولة',
      risk: 'مخاطر',
      verified: 'موثق',
      notVerified: 'غير موثق',
      search: 'بحث...',
      filter: 'تصفية',
    },
    en: {
      title: 'Admin Dashboard',
      tabs: {
        overview: 'Overview',
        employees: 'Employees',
        clients: 'Clients',
        orders: 'Orders',
        shipping: 'Shipping',
        alerts: 'Alerts',
        analytics: 'Analytics',
      },
      stats: {
        totalUsers: 'Users',
        activeBuyers: 'Buyers',
        activeSellers: 'Sellers',
        totalListings: 'Listings',
        activeListings: 'Active',
        totalOrders: 'Orders',
        pendingOrders: 'Pending',
        completedOrders: 'Completed',
        guaranteeClaims: 'Guarantees',
        pendingGuaranteeClaims: 'Unresolved',
        averageOrderValue: 'Avg Order',
        platformRevenue: 'Revenue',
      },
      online: 'Online',
      offline: 'Offline',
      tickets: 'tickets',
      resolved: 'resolved',
      risk: 'Risk',
      verified: 'Verified',
      notVerified: 'Not verified',
      search: 'Search...',
      filter: 'Filter',
    }
  }[lang];

  // Stat cards configuration
  const statCards = [
    { key: 'totalUsers', icon: FaUsers, value: stats.totalUsers, color: '#3b82f6' },
    { key: 'activeBuyers', icon: FaShoppingCart, value: stats.activeBuyers, color: '#22c55e' },
    { key: 'activeSellers', icon: FaBox, value: stats.activeSellers, color: '#f59e0b' },
    { key: 'totalListings', icon: FaBox, value: stats.totalListings, color: '#8b5cf6' },
    { key: 'activeListings', icon: FaCheckCircle, value: stats.activeListings, color: '#10b981' },
    { key: 'totalOrders', icon: FaShoppingCart, value: stats.totalOrders, color: '#06b6d4' },
    { key: 'pendingOrders', icon: FaClock, value: stats.pendingOrders, color: '#f59e0b' },
    { key: 'completedOrders', icon: FaCheckCircle, value: stats.completedOrders, color: '#22c55e' },
    { key: 'guaranteeClaims', icon: FaExclamationTriangle, value: stats.guaranteeClaims, color: '#ef4444' },
    { key: 'pendingGuaranteeClaims', icon: FaClock, value: stats.pendingGuaranteeClaims, color: '#f97316' },
    { key: 'averageOrderValue', icon: FaDollarSign, value: `${stats.averageOrderValue} ${stats.currency}`, color: '#ec4899' },
    { key: 'platformRevenue', icon: FaChartLine, value: `${stats.platformRevenue} ${stats.currency}`, color: '#84cc16' },
  ];

  // Render overview tab
  const renderOverview = () => (
    <div className="sa-overview">
      <div className="sa-stats-grid">
        {statCards.map((card, idx) => (
          <motion.div
            key={card.key}
            className="sa-stat-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            style={{ borderLeftColor: card.color }}
          >
            <div className="sa-stat-icon" style={{ color: card.color }}>
              <card.icon />
            </div>
            <div className="sa-stat-content">
              <span className="sa-stat-value">{card.value}</span>
              <span className="sa-stat-label">{t.stats[card.key as keyof typeof t.stats]}</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Quick alerts preview */}
      <div className="sa-alerts-preview">
        <h3>Alertes récentes</h3>
        {alerts.filter(a => !a.isResolved).slice(0, 3).map(alert => (
          <div key={alert.alertId} className={`sa-alert-item ${alert.severity}`}>
            <FaExclamationTriangle />
            <div>
              <strong>{alert.title}</strong>
              <p>{alert.description}</p>
            </div>
            <span className="sa-alert-time">
              {new Date(alert.createdAt).toLocaleDateString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );

  // Render employees tab
  const renderEmployees = () => (
    <div className="sa-employees">
      <div className="sa-table-header">
        <div className="sa-search-bar">
          <FaSearch />
          <input type="text" placeholder={t.search} />
        </div>
        <button className="sa-filter-btn"><FaFilter /> {t.filter}</button>
      </div>

      <div className="sa-table">
        <div className="sa-table-row header">
          <span>Employé</span>
          <span>Rôle</span>
          <span>Statut</span>
          <span>Tickets</span>
          <span>Résolus</span>
          <span>Actions</span>
        </div>
        {employees.map(emp => (
          <motion.div 
            key={emp.employeeId} 
            className="sa-table-row"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="sa-employee-info">
              <div className={`sa-status-dot ${emp.isOnline ? 'online' : 'offline'}`} />
              <div>
                <strong>{emp.name}</strong>
                <small>{emp.email}</small>
              </div>
            </div>
            <span className={`sa-role-badge ${emp.role}`}>{emp.role}</span>
            <span className={`sa-status-text ${emp.isOnline ? 'online' : 'offline'}`}>
              {emp.isOnline ? t.online : t.offline}
            </span>
            <span>{emp.assignedTickets} {t.tickets}</span>
            <span>{emp.resolvedTickets} {t.resolved}</span>
            <button className="sa-action-btn">Gérer</button>
          </motion.div>
        ))}
      </div>
    </div>
  );

  // Render clients tab
  const renderClients = () => (
    <div className="sa-clients">
      <div className="sa-table-header">
        <div className="sa-search-bar">
          <FaSearch />
          <input type="text" placeholder={t.search} />
        </div>
      </div>

      <div className="sa-table">
        <div className="sa-table-row header">
          <span>Client</span>
          <span>Commandes</span>
          <span>Dépensé</span>
          <span>Garanties</span>
          <span>Vérification</span>
          <span>Risque</span>
        </div>
        {clients.map(client => (
          <motion.div 
            key={client.clientId} 
            className="sa-table-row"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div>
              <strong>{client.name}</strong>
              <small>{client.email}</small>
            </div>
            <span>{client.totalOrders}</span>
            <span>{client.totalSpent} TND</span>
            <span>{client.activeGuarantees}</span>
            <span className={`sa-verified-badge ${client.isVerified ? 'yes' : 'no'}`}>
              {client.isVerified ? t.verified : t.notVerified}
            </span>
            <span className={`sa-risk-badge ${client.riskLevel}`}>
              {t.risk}: {client.riskLevel}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );

  // Render shipping tab
  const renderShipping = () => (
    <div className="sa-shipping">
      <div className="sa-shipping-grid">
        {shipments.map(ship => (
          <motion.div 
            key={ship.trackingId} 
            className="sa-shipment-card"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="sa-shipment-header">
              <FaTruck />
              <div>
                <strong>{ship.carrier}</strong>
                <small>#{ship.trackingNumber}</small>
              </div>
              <span className={`sa-shipment-status ${ship.status}`}>
                {ship.status.replace('-', ' ')}
              </span>
            </div>
            <div className="sa-shipment-timeline">
              {ship.events.map((evt, idx) => (
                <div key={idx} className="sa-shipment-event">
                  <span className="sa-event-time">{new Date(evt.timestamp).toLocaleTimeString()}</span>
                  <span className="sa-event-location">{evt.location}</span>
                  <span className="sa-event-desc">{evt.description}</span>
                </div>
              ))}
            </div>
            <div className="sa-shipment-footer">
              <span>Livraison estimée: {new Date(ship.estimatedDelivery).toLocaleDateString()}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );

  // Render alerts tab
  const renderAlerts = () => (
    <div className="sa-alerts">
      {alerts.map(alert => (
        <motion.div 
          key={alert.alertId} 
          className={`sa-alert-card ${alert.severity} ${alert.isResolved ? 'resolved' : ''}`}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className="sa-alert-icon">
            {alert.severity === 'critical' ? <FaExclamationTriangle /> : 
             alert.severity === 'warning' ? <FaClock /> : <FaCheckCircle />}
          </div>
          <div className="sa-alert-content">
            <div className="sa-alert-meta">
              <span className={`sa-alert-severity ${alert.severity}`}>{alert.severity}</span>
              <span className="sa-alert-category">{alert.category}</span>
              <span className="sa-alert-date">{new Date(alert.createdAt).toLocaleDateString()}</span>
            </div>
            <h4>{alert.title}</h4>
            <p>{alert.description}</p>
            {alert.isResolved && (
              <span className="sa-resolved-badge">
                Résolu par {alert.resolvedBy} le {new Date(alert.resolvedAt!).toLocaleDateString()}
              </span>
            )}
          </div>
          {!alert.isResolved && (
            <button className="sa-resolve-btn">Résoudre</button>
          )}
        </motion.div>
      ))}
    </div>
  );

  const tabs: { id: AdminTab; icon: any; label: string }[] = [
    { id: 'overview', icon: FaChartLine, label: t.tabs.overview },
    { id: 'employees', icon: FaUserShield, label: t.tabs.employees },
    { id: 'clients', icon: FaUsers, label: t.tabs.clients },
    { id: 'orders', icon: FaShoppingCart, label: t.tabs.orders },
    { id: 'shipping', icon: FaTruck, label: t.tabs.shipping },
    { id: 'alerts', icon: FaExclamationTriangle, label: t.tabs.alerts },
    { id: 'analytics', icon: FaChartLine, label: t.tabs.analytics },
  ];

  return (
    <div className="sa-container" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="sa-header">
        <FaUserShield className="sa-header-icon" />
        <h1>{t.title}</h1>
        <div className="sa-live-indicator">
          <span className="sa-live-dot" />
          LIVE
        </div>
      </div>

      <div className="sa-tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`sa-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <tab.icon />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="sa-content"
        >
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'employees' && renderEmployees()}
          {activeTab === 'clients' && renderClients()}
          {activeTab === 'orders' && renderOverview()}
          {activeTab === 'shipping' && renderShipping()}
          {activeTab === 'alerts' && renderAlerts()}
          {activeTab === 'analytics' && renderOverview()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
