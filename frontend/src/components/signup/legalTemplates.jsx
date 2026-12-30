import { FaRobot, FaMagic } from "react-icons/fa";

/**
 * AI summary templates for the legal-documents modal. Pure JSX data —
 * the modal renders `PRIVACY_TEMPLATES[summaryTemplateIndex]` or
 * `TERMS_TEMPLATES[summaryTemplateIndex]`.
 */

export const PRIVACY_TEMPLATES = [
  // Template 1 (Short Version)
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500" key="p1">
    <div className="flex items-center gap-3 text-emerald-400 mb-2">
      <FaMagic className="text-xl" />
      <h3 className="text-lg font-bold">AI Summary: Short Version</h3>
    </div>
    <div className="bg-white/5 border border-white/10 rounded-xl p-5">
      <p className="text-white/80 leading-7 text-sm">
        FairFare collects basic personal information such as your name, email, UPI ID, and expense-related data to provide and improve its services. Device and usage information may also be collected for analytics and performance monitoring. Your data is used to manage transactions, send notifications, prevent misuse, and enhance user experience. FairFare does not sell personal information and only shares data with trusted service providers or when legally required. Security measures such as encryption and password protection are implemented, although absolute security cannot be guaranteed. Users may request access, correction, or deletion of their data by contacting support.
      </p>
    </div>
  </div>,

  // Template 2 (User-Friendly Version)
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500" key="p2">
    <div className="flex items-center gap-3 text-blue-400 mb-2">
      <FaRobot className="text-xl" />
      <h3 className="text-lg font-bold">AI Summary: User-Friendly Version</h3>
    </div>
    <div className="bg-white/5 border border-white/10 rounded-xl p-5">
      <p className="text-white/80 leading-7 text-sm">
        FairFare gathers only the information necessary to help users track and split expenses effectively. This includes account details, transaction records, and limited technical data like device information and app usage. The information is used to operate the platform, send reminders, and improve functionality. Personal data is never sold and is shared only with essential service partners or when required by law. Data is stored securely and retained only as long as necessary. Users have the right to access, update, or request deletion of their information at any time.
      </p>
    </div>
  </div>,

  // Template 3 (Compact Legal Version)
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500" key="p3">
    <div className="flex items-center gap-3 text-purple-400 mb-2">
      <FaMagic className="text-xl" />
      <h3 className="text-lg font-bold">AI Summary: Compact Legal Version</h3>
    </div>
    <div className="bg-white/5 border border-white/10 rounded-xl p-5">
      <p className="text-white/80 leading-7 text-sm">
        FairFare collects personal, transactional, and technical data to deliver and maintain its expense-management services. Information is processed for service functionality, communication, fraud prevention, and analytics. Data may be shared with authorized service providers or legal authorities when necessary but is never sold. Reasonable security safeguards are applied, and information is retained only for operational or legal purposes. Users may exercise rights relating to access, correction, or deletion of their personal data by contacting FairFare.
      </p>
    </div>
  </div>
];

export const TERMS_TEMPLATES = [
  // Template 1 (Short Version)
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500" key="t1">
    <div className="flex items-center gap-3 text-emerald-400 mb-2">
      <FaMagic className="text-xl" />
      <h3 className="text-lg font-bold">AI Summary: Short Version</h3>
    </div>
    <div className="bg-white/5 border border-white/10 rounded-xl p-5">
      <p className="text-white/80 leading-7 text-sm">
        By using FairFare, users agree to follow the platform’s rules and use the service only for lawful purposes. Users are responsible for maintaining account security and ensuring accurate information. FairFare provides tools for tracking and splitting expenses but does not directly process payments. The service is provided as is, without guarantees of uninterrupted operation or absolute accuracy. FairFare is not liable for payment disputes, user errors, or third-party service failures.
      </p>
    </div>
  </div>,

  // Template 2 (User-Friendly Version)
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500" key="t2">
    <div className="flex items-center gap-3 text-rose-400 mb-2">
      <FaRobot className="text-xl" />
      <h3 className="text-lg font-bold">AI Summary: User-Friendly Version</h3>
    </div>
    <div className="bg-white/5 border border-white/10 rounded-xl p-5">
      <p className="text-white/80 leading-7 text-sm">
        FairFare allows users to manage shared expenses and track balances with friends or groups. Users must be eligible to use the service, protect their account credentials, and avoid misuse or illegal activity. Payments between users are handled externally or through third-party services, and FairFare is not responsible for transaction disputes. The platform may suspend accounts that violate its rules. Continued use of the service means acceptance of any updated terms.
      </p>
    </div>
  </div>,

  // Template 3 (Compact Legal Version)
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500" key="t3">
    <div className="flex items-center gap-3 text-cyan-400 mb-2">
      <FaMagic className="text-xl" />
      <h3 className="text-lg font-bold">AI Summary: Compact Legal Version</h3>
    </div>
    <div className="bg-white/5 border border-white/10 rounded-xl p-5">
      <p className="text-white/80 leading-7 text-sm">
        These Terms govern access to and use of FairFare services. Users must comply with eligibility requirements, maintain account security, and use the platform lawfully. FairFare functions as an expense-tracking tool and does not assume responsibility for external payment transactions. The service is provided without warranties, and liability is limited to the extent permitted by law. FairFare may suspend or terminate access for violations, and all disputes are governed by Indian law under the jurisdiction of New Delhi courts.
      </p>
    </div>
  </div>
];
