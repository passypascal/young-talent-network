import { useLanguage } from './LanguageContext';

type Dict = Record<string, string>;
const en: Dict = {
  notifications: 'Notifications', all: 'All', unread: 'Unread', markAll: 'Mark all as read', empty: 'No notifications yet', upToDate: "You're all caught up",
  messages: 'Messages', connections: 'Connections', events: 'Events', communities: 'Communities', opportunities: 'Opportunities', courses: 'Training', reactions: 'Reactions',
  signIn: 'Sign in to see your notifications', open: 'Open', delete: 'Delete',
  myCommunities: 'My communities', discover: 'Discover', search: 'Search communities…', join: 'Join', leave: 'Leave', members: 'members', create: 'Create a community',
  name: 'Name', description: 'Description', private: 'Private community', cancel: 'Cancel', confirm: 'Confirm',
  confirmCreate: 'Create this community? It will be publicly visible unless private.', confirmJoin: 'Join this community? The creator will be notified.',
  noCommunities: 'No community yet. Be the first to create one!', noJoined: "You haven't joined any community yet.", error: 'Something went wrong', created: 'Community created', joined: 'Welcome to the community', left: 'You left the community',
};
const fr: Dict = {
  notifications: 'Notifications', all: 'Toutes', unread: 'Non lues', markAll: 'Tout marquer lu', empty: 'Aucune notification pour le moment', upToDate: 'Tout est à jour',
  messages: 'Messages', connections: 'Connexions', events: 'Événements', communities: 'Communautés', opportunities: 'Opportunités', courses: 'Formations', reactions: 'Réactions',
  signIn: 'Connectez-vous pour voir vos notifications', open: 'Ouvrir', delete: 'Supprimer',
  myCommunities: 'Mes communautés', discover: 'Découvrir', search: 'Rechercher une communauté…', join: 'Rejoindre', leave: 'Quitter', members: 'membres', create: 'Créer une communauté',
  name: 'Nom', description: 'Description', private: 'Communauté privée', cancel: 'Annuler', confirm: 'Confirmer',
  confirmCreate: 'Créer cette communauté ? Elle sera visible publiquement sauf si elle est privée.', confirmJoin: 'Rejoindre cette communauté ? Le créateur sera notifié.',
  noCommunities: 'Aucune communauté pour l’instant. Créez la première !', noJoined: "Vous n'avez rejoint aucune communauté.", error: 'Une erreur est survenue', created: 'Communauté créée', joined: 'Bienvenue dans la communauté', left: 'Vous avez quitté la communauté',
};
const ru: Dict = {
  notifications: 'Уведомления', all: 'Все', unread: 'Непрочитанные', markAll: 'Отметить все', empty: 'Пока нет уведомлений', upToDate: 'Всё прочитано',
  messages: 'Сообщения', connections: 'Контакты', events: 'События', communities: 'Сообщества', opportunities: 'Возможности', courses: 'Обучение', reactions: 'Реакции',
  signIn: 'Войдите, чтобы видеть уведомления', open: 'Открыть', delete: 'Удалить',
  myCommunities: 'Мои сообщества', discover: 'Обзор', search: 'Поиск сообществ…', join: 'Вступить', leave: 'Выйти', members: 'участников', create: 'Создать сообщество',
  name: 'Название', description: 'Описание', private: 'Закрытое сообщество', cancel: 'Отмена', confirm: 'Подтвердить',
  confirmCreate: 'Создать сообщество? Оно будет видно всем, если не закрытое.', confirmJoin: 'Вступить в сообщество? Создатель получит уведомление.',
  noCommunities: 'Сообществ пока нет. Создайте первое!', noJoined: 'Вы ещё не вступили ни в одно сообщество.', error: 'Произошла ошибка', created: 'Сообщество создано', joined: 'Добро пожаловать', left: 'Вы покинули сообщество',
};
const es: Dict = {
  notifications: 'Notificaciones', all: 'Todas', unread: 'No leídas', markAll: 'Marcar todo como leído', empty: 'Aún no hay notificaciones', upToDate: 'Estás al día',
  messages: 'Mensajes', connections: 'Conexiones', events: 'Eventos', communities: 'Comunidades', opportunities: 'Oportunidades', courses: 'Formación', reactions: 'Reacciones',
  signIn: 'Inicia sesión para ver tus notificaciones', open: 'Abrir', delete: 'Eliminar',
  myCommunities: 'Mis comunidades', discover: 'Descubrir', search: 'Buscar comunidades…', join: 'Unirse', leave: 'Salir', members: 'miembros', create: 'Crear una comunidad',
  name: 'Nombre', description: 'Descripción', private: 'Comunidad privada', cancel: 'Cancelar', confirm: 'Confirmar',
  confirmCreate: '¿Crear esta comunidad? Será pública salvo que sea privada.', confirmJoin: '¿Unirte a esta comunidad? Se avisará al creador.',
  noCommunities: 'Aún no hay comunidades. ¡Crea la primera!', noJoined: 'Aún no te has unido a ninguna comunidad.', error: 'Algo salió mal', created: 'Comunidad creada', joined: 'Bienvenido a la comunidad', left: 'Has salido de la comunidad',
};
const ar: Dict = {
  notifications: 'الإشعارات', all: 'الكل', unread: 'غير مقروءة', markAll: 'تعليم الكل كمقروء', empty: 'لا توجد إشعارات بعد', upToDate: 'لا جديد',
  messages: 'الرسائل', connections: 'العلاقات', events: 'الفعاليات', communities: 'المجتمعات', opportunities: 'الفرص', courses: 'التدريب', reactions: 'التفاعلات',
  signIn: 'سجّل الدخول لرؤية إشعاراتك', open: 'فتح', delete: 'حذف',
  myCommunities: 'مجتمعاتي', discover: 'اكتشف', search: 'ابحث عن مجتمع…', join: 'انضمام', leave: 'مغادرة', members: 'أعضاء', create: 'إنشاء مجتمع',
  name: 'الاسم', description: 'الوصف', private: 'مجتمع خاص', cancel: 'إلغاء', confirm: 'تأكيد',
  confirmCreate: 'إنشاء هذا المجتمع؟ سيكون مرئياً للجميع ما لم يكن خاصاً.', confirmJoin: 'الانضمام إلى هذا المجتمع؟ سيتم إشعار المنشئ.',
  noCommunities: 'لا توجد مجتمعات بعد. أنشئ الأول!', noJoined: 'لم تنضم إلى أي مجتمع بعد.', error: 'حدث خطأ', created: 'تم إنشاء المجتمع', joined: 'مرحباً بك في المجتمع', left: 'غادرت المجتمع',
};
const pt: Dict = {
  notifications: 'Notificações', all: 'Todas', unread: 'Não lidas', markAll: 'Marcar tudo como lido', empty: 'Ainda sem notificações', upToDate: 'Tudo em dia',
  messages: 'Mensagens', connections: 'Conexões', events: 'Eventos', communities: 'Comunidades', opportunities: 'Oportunidades', courses: 'Formação', reactions: 'Reações',
  signIn: 'Entre para ver suas notificações', open: 'Abrir', delete: 'Excluir',
  myCommunities: 'Minhas comunidades', discover: 'Descobrir', search: 'Pesquisar comunidades…', join: 'Entrar', leave: 'Sair', members: 'membros', create: 'Criar comunidade',
  name: 'Nome', description: 'Descrição', private: 'Comunidade privada', cancel: 'Cancelar', confirm: 'Confirmar',
  confirmCreate: 'Criar esta comunidade? Será pública, salvo se for privada.', confirmJoin: 'Entrar nesta comunidade? O criador será notificado.',
  noCommunities: 'Ainda não há comunidades. Crie a primeira!', noJoined: 'Você ainda não entrou em nenhuma comunidade.', error: 'Algo deu errado', created: 'Comunidade criada', joined: 'Bem-vindo à comunidade', left: 'Você saiu da comunidade',
};
const dicts: Record<string, Dict> = { en, fr, ru, es, ar, pt };

export const useConnectedT = () => {
  const { language } = useLanguage();
  return (key: string) => dicts[language]?.[key] ?? en[key] ?? key;
};
