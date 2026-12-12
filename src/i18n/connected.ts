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

// Shared administration and companion labels in all supported languages.
Object.assign(en, {"identity": "Publish as", "personalIdentity": "My profile", "adminIdentity": "YAT Administration", "yatIdentity": "YAT Official", "memberIdentity": "A member", "findMember": "Find a member…", "editContent": "Edit", "saveChanges": "Save changes", "confirmPublishContent": "Confirm publication under this identity?", "manageShop": "Manage shop", "shopName": "Shop name", "shopSaved": "Shop saved", "assistantHello": "Hello, I’m your YAT assistant.", "assistantPlaceholder": "What would you like to do?", "assistantOpen": "Open YAT assistant", "assistantClose": "Hide YAT assistant", "assistantWorking": "Preparing your response…", "assistantFailed": "Unable to complete your request. Your text has been preserved.", "retryAction": "Retry", "profileUpdated": "Profile updated", "reviewAction": "Review before confirming", "navigateAction": "Open page", "profileAction": "Update my profile", "searchAction": "Search", "postAction": "Prepare a post", "productAction": "Prepare a product", "eventAction": "Prepare an event", "shop": "Shop", "seller": "Seller", "official": "Official YAT", "assistantSubtitle": "Your YAT companion"});
Object.assign(fr, {"identity": "Publier au nom de", "personalIdentity": "Mon profil", "adminIdentity": "Administration YAT", "yatIdentity": "YAT officiel", "memberIdentity": "Un membre", "findMember": "Rechercher un membre…", "editContent": "Modifier", "saveChanges": "Enregistrer les modifications", "confirmPublishContent": "Confirmer la publication sous cette identité ?", "manageShop": "Gérer la boutique", "shopName": "Nom de la boutique", "shopSaved": "Boutique enregistrée", "assistantHello": "Bonjour, je suis votre assistant YAT.", "assistantPlaceholder": "Que souhaitez-vous faire ?", "assistantOpen": "Appeler l’assistant YAT", "assistantClose": "Masquer l’assistant YAT", "assistantWorking": "Préparation de votre réponse…", "assistantFailed": "Impossible de terminer votre demande. Votre texte a été conservé.", "retryAction": "Réessayer", "profileUpdated": "Profil mis à jour", "reviewAction": "Vérifier avant de confirmer", "navigateAction": "Ouvrir la page", "profileAction": "Modifier mon profil", "searchAction": "Rechercher", "postAction": "Préparer une publication", "productAction": "Préparer un produit", "eventAction": "Préparer un événement", "shop": "Boutique", "seller": "Vendeur", "official": "YAT officiel", "assistantSubtitle": "Votre compagnon YAT"});
Object.assign(ru, {"identity": "Опубликовать от имени", "personalIdentity": "Мой профиль", "adminIdentity": "Администрация YAT", "yatIdentity": "Официальный YAT", "memberIdentity": "Участник", "findMember": "Найти участника…", "editContent": "Изменить", "saveChanges": "Сохранить изменения", "confirmPublishContent": "Подтвердить публикацию от этого имени?", "manageShop": "Управлять магазином", "shopName": "Название магазина", "shopSaved": "Магазин сохранён", "assistantHello": "Здравствуйте, я ваш помощник YAT.", "assistantPlaceholder": "Что вы хотите сделать?", "assistantOpen": "Вызвать помощника YAT", "assistantClose": "Скрыть помощника YAT", "assistantWorking": "Подготовка ответа…", "assistantFailed": "Не удалось выполнить запрос. Ваш текст сохранён.", "retryAction": "Повторить", "profileUpdated": "Профиль обновлён", "reviewAction": "Проверьте перед подтверждением", "navigateAction": "Открыть страницу", "profileAction": "Обновить мой профиль", "searchAction": "Поиск", "postAction": "Подготовить публикацию", "productAction": "Подготовить товар", "eventAction": "Подготовить событие", "shop": "Магазин", "seller": "Продавец", "official": "Официальный YAT", "assistantSubtitle": "Ваш помощник YAT"});
Object.assign(es, {"identity": "Publicar como", "personalIdentity": "Mi perfil", "adminIdentity": "Administración YAT", "yatIdentity": "YAT oficial", "memberIdentity": "Un miembro", "findMember": "Buscar un miembro…", "editContent": "Editar", "saveChanges": "Guardar cambios", "confirmPublishContent": "¿Confirmar la publicación con esta identidad?", "manageShop": "Gestionar tienda", "shopName": "Nombre de la tienda", "shopSaved": "Tienda guardada", "assistantHello": "Hola, soy tu asistente YAT.", "assistantPlaceholder": "¿Qué quieres hacer?", "assistantOpen": "Abrir asistente YAT", "assistantClose": "Ocultar asistente YAT", "assistantWorking": "Preparando respuesta…", "assistantFailed": "No se pudo completar la solicitud. Tu texto se ha conservado.", "retryAction": "Reintentar", "profileUpdated": "Perfil actualizado", "reviewAction": "Revisar antes de confirmar", "navigateAction": "Abrir página", "profileAction": "Actualizar mi perfil", "searchAction": "Buscar", "postAction": "Preparar publicación", "productAction": "Preparar producto", "eventAction": "Preparar evento", "shop": "Tienda", "seller": "Vendedor", "official": "YAT oficial", "assistantSubtitle": "Tu compañero YAT"});
Object.assign(ar, {"identity": "النشر باسم", "personalIdentity": "ملفي الشخصي", "adminIdentity": "إدارة YAT", "yatIdentity": "YAT الرسمي", "memberIdentity": "عضو", "findMember": "البحث عن عضو…", "editContent": "تعديل", "saveChanges": "حفظ التغييرات", "confirmPublishContent": "تأكيد النشر بهذه الهوية؟", "manageShop": "إدارة المتجر", "shopName": "اسم المتجر", "shopSaved": "تم حفظ المتجر", "assistantHello": "مرحباً، أنا مساعدك في YAT.", "assistantPlaceholder": "ماذا تريد أن تفعل؟", "assistantOpen": "استدعاء مساعد YAT", "assistantClose": "إخفاء مساعد YAT", "assistantWorking": "جارٍ إعداد الرد…", "assistantFailed": "تعذر إكمال الطلب. تم الاحتفاظ بنصك.", "retryAction": "إعادة المحاولة", "profileUpdated": "تم تحديث الملف", "reviewAction": "راجع قبل التأكيد", "navigateAction": "فتح الصفحة", "profileAction": "تحديث ملفي", "searchAction": "بحث", "postAction": "إعداد منشور", "productAction": "إعداد منتج", "eventAction": "إعداد فعالية", "shop": "متجر", "seller": "البائع", "official": "YAT الرسمي", "assistantSubtitle": "رفيقك في YAT"});
Object.assign(pt, {"identity": "Publicar como", "personalIdentity": "Meu perfil", "adminIdentity": "Administração YAT", "yatIdentity": "YAT oficial", "memberIdentity": "Um membro", "findMember": "Buscar membro…", "editContent": "Editar", "saveChanges": "Salvar alterações", "confirmPublishContent": "Confirmar publicação com esta identidade?", "manageShop": "Gerenciar loja", "shopName": "Nome da loja", "shopSaved": "Loja salva", "assistantHello": "Olá, sou seu assistente YAT.", "assistantPlaceholder": "O que deseja fazer?", "assistantOpen": "Abrir assistente YAT", "assistantClose": "Ocultar assistente YAT", "assistantWorking": "Preparando resposta…", "assistantFailed": "Não foi possível concluir. Seu texto foi preservado.", "retryAction": "Tentar novamente", "profileUpdated": "Perfil atualizado", "reviewAction": "Revisar antes de confirmar", "navigateAction": "Abrir página", "profileAction": "Atualizar meu perfil", "searchAction": "Pesquisar", "postAction": "Preparar publicação", "productAction": "Preparar produto", "eventAction": "Preparar evento", "shop": "Loja", "seller": "Vendedor", "official": "YAT oficial", "assistantSubtitle": "Seu companheiro YAT"});
Object.assign(en, { officialShop: "YAT Official Shop", certifiedFilter: "YAT certified products", officialEmpty: "No official YAT products yet.", officialCreate: "Create the first one" });
Object.assign(fr, { officialShop: "Boutique Officielle YAT", certifiedFilter: "Produits certifiés YAT", officialEmpty: "Aucun produit officiel YAT pour le moment.", officialCreate: "Créer le premier" });
Object.assign(ru, { officialShop: "Официальный магазин YAT", certifiedFilter: "Сертифицированные товары YAT", officialEmpty: "Официальных товаров YAT пока нет.", officialCreate: "Создать первый" });
Object.assign(es, { officialShop: "Tienda Oficial YAT", certifiedFilter: "Productos certificados YAT", officialEmpty: "Aún no hay productos oficiales YAT.", officialCreate: "Crear el primero" });
Object.assign(ar, { officialShop: "متجر YAT الرسمي", certifiedFilter: "منتجات معتمدة من YAT", officialEmpty: "لا توجد منتجات YAT رسمية بعد.", officialCreate: "أنشئ الأول" });
Object.assign(pt, { officialShop: "Loja Oficial YAT", certifiedFilter: "Produtos certificados YAT", officialEmpty: "Ainda não há produtos oficiais YAT.", officialCreate: "Criar o primeiro" });
