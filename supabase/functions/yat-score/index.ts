import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const PROFILE_FIELDS = ['name','bio','avatar_url','cover_photo_url','city','country','sport_type','professional_title','languages','talent_level','availability','about_me','birth_date','phone','website'];

const SCORE_TEXT: Record<string, any> = {
  en: { labels: { completion: 'Profile completion', skills: 'Skills', achievements: 'Achievements', experiences: 'Experience', portfolio: 'Portfolio (media)', verification: 'Verified profile', recommendations: 'Recommendations', activity: 'Activity', connections: 'Connections', opportunities: 'Opportunities obtained' }, yes: 'Yes', no: 'No', none: 'None', posts: 'posts', then: 'then', excellent: 'Excellent! Your YAT Score is {total}/100. Keep up your activity.', base: 'Your YAT Score is {total}/100.', complete: 'Complete your profile ({completion}%) — earn up to {gain} pts', portfolioTip: 'Add {count} media items to your portfolio (photos, videos)', verificationTip: 'Get your profile verified for +10 pts and more visibility', skillsTip: 'Add {count} skills to your profile', achievementsTip: 'Document your key achievements (competitions, awards, projects)', experiencesTip: 'Add your professional or sports experience', connectionsTip: 'Connect with more talents and organizations', recommendationsTip: 'Ask your collaborators for recommendations', activityTip: 'Post regularly to increase your activity' },
  fr: { labels: { completion: 'Complétude du profil', skills: 'Compétences', achievements: 'Réalisations', experiences: 'Expériences', portfolio: 'Portfolio (médias)', verification: 'Profil vérifié', recommendations: 'Recommandations', activity: 'Activité', connections: 'Connexions', opportunities: 'Opportunités obtenues' }, yes: 'Oui', no: 'Non', none: 'Aucune', posts: 'publications', then: 'puis', excellent: 'Excellent ! Votre YAT Score est {total}/100. Maintenez votre activité.', base: 'Votre YAT Score est {total}/100.', complete: 'Complétez votre profil ({completion}%) — gagnez jusqu’à {gain} pts', portfolioTip: 'Ajoutez {count} médias à votre portfolio (photos, vidéos)', verificationTip: 'Faites vérifier votre profil pour +10 pts et plus de visibilité', skillsTip: 'Ajoutez {count} compétences à votre profil', achievementsTip: 'Documentez vos réalisations clés (concours, prix, projets)', experiencesTip: 'Ajoutez vos expériences professionnelles ou sportives', connectionsTip: 'Connectez-vous avec plus de talents et organisations', recommendationsTip: 'Demandez des recommandations à vos collaborateurs', activityTip: 'Publiez régulièrement pour augmenter votre activité' },
  ru: { labels: { completion: 'Заполнение профиля', skills: 'Навыки', achievements: 'Достижения', experiences: 'Опыт', portfolio: 'Портфолио (медиа)', verification: 'Проверенный профиль', recommendations: 'Рекомендации', activity: 'Активность', connections: 'Связи', opportunities: 'Полученные возможности' }, yes: 'Да', no: 'Нет', none: 'Нет', posts: 'публикаций', then: 'затем', excellent: 'Отлично! Ваш YAT Score — {total}/100. Поддерживайте активность.', base: 'Ваш YAT Score — {total}/100.', complete: 'Заполните профиль ({completion}%) — получите до {gain} баллов', portfolioTip: 'Добавьте {count} медиа в портфолио (фото, видео)', verificationTip: 'Подтвердите профиль для +10 баллов и большей видимости', skillsTip: 'Добавьте {count} навыков в профиль', achievementsTip: 'Документируйте достижения (конкурсы, награды, проекты)', experiencesTip: 'Добавьте профессиональный или спортивный опыт', connectionsTip: 'Связывайтесь с другими талантами и организациями', recommendationsTip: 'Попросите рекомендации у коллег', activityTip: 'Публикуйте регулярно для повышения активности' },
  es: { labels: { completion: 'Perfil completado', skills: 'Habilidades', achievements: 'Logros', experiences: 'Experiencia', portfolio: 'Portfolio (multimedia)', verification: 'Perfil verificado', recommendations: 'Recomendaciones', activity: 'Actividad', connections: 'Conexiones', opportunities: 'Oportunidades obtenidas' }, yes: 'Sí', no: 'No', none: 'Ninguna', posts: 'publicaciones', then: 'luego', excellent: '¡Excelente! Tu YAT Score es {total}/100. Mantén tu actividad.', base: 'Tu YAT Score es {total}/100.', complete: 'Completa tu perfil ({completion}%) — gana hasta {gain} puntos', portfolioTip: 'Añade {count} archivos multimedia a tu portfolio', verificationTip: 'Verifica tu perfil para ganar +10 puntos y más visibilidad', skillsTip: 'Añade {count} habilidades a tu perfil', achievementsTip: 'Documenta tus logros (concursos, premios, proyectos)', experiencesTip: 'Añade tu experiencia profesional o deportiva', connectionsTip: 'Conecta con más talentos y organizaciones', recommendationsTip: 'Pide recomendaciones a tus colaboradores', activityTip: 'Publica regularmente para aumentar tu actividad' },
  ar: { labels: { completion: 'اكتمال الملف', skills: 'المهارات', achievements: 'الإنجازات', experiences: 'الخبرات', portfolio: 'معرض الوسائط', verification: 'ملف موثق', recommendations: 'التوصيات', activity: 'النشاط', connections: 'العلاقات', opportunities: 'الفرص المحققة' }, yes: 'نعم', no: 'لا', none: 'لا شيء', posts: 'منشورات', then: 'ثم', excellent: 'ممتاز! نتيجة YAT الخاصة بك هي {total}/100. حافظ على نشاطك.', base: 'نتيجة YAT الخاصة بك هي {total}/100.', complete: 'أكمل ملفك ({completion}%) — اربح حتى {gain} نقطة', portfolioTip: 'أضف {count} وسائط إلى معرض أعمالك', verificationTip: 'وثّق ملفك للحصول على +10 نقاط وظهور أكبر', skillsTip: 'أضف {count} مهارات إلى ملفك', achievementsTip: 'وثّق إنجازاتك (المسابقات والجوائز والمشاريع)', experiencesTip: 'أضف خبراتك المهنية أو الرياضية', connectionsTip: 'تواصل مع المزيد من المواهب والمنظمات', recommendationsTip: 'اطلب توصيات من المتعاونين معك', activityTip: 'انشر بانتظام لزيادة نشاطك' },
  pt: { labels: { completion: 'Perfil concluído', skills: 'Competências', achievements: 'Conquistas', experiences: 'Experiência', portfolio: 'Portefólio (multimédia)', verification: 'Perfil verificado', recommendations: 'Recomendações', activity: 'Atividade', connections: 'Ligações', opportunities: 'Oportunidades obtidas' }, yes: 'Sim', no: 'Não', none: 'Nenhuma', posts: 'publicações', then: 'depois', excellent: 'Excelente! O seu YAT Score é {total}/100. Mantenha a atividade.', base: 'O seu YAT Score é {total}/100.', complete: 'Complete o seu perfil ({completion}%) — ganhe até {gain} pontos', portfolioTip: 'Adicione {count} multimédias ao seu portefólio', verificationTip: 'Verifique o perfil para +10 pontos e maior visibilidade', skillsTip: 'Adicione {count} competências ao perfil', achievementsTip: 'Documente as suas conquistas (concursos, prémios, projetos)', experiencesTip: 'Adicione experiência profissional ou desportiva', connectionsTip: 'Ligue-se a mais talentos e organizações', recommendationsTip: 'Peça recomendações aos seus colaboradores', activityTip: 'Publique regularmente para aumentar a atividade' },
};
const fill = (template: string, values: Record<string, string | number>) => Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, String(value)), template);

function profileCompletion(p: any): number {
  if (!p) return 0;
  const filled = PROFILE_FIELDS.filter(f => {
    const v = p[f];
    if (Array.isArray(v)) return v.length > 0;
    return v !== null && v !== undefined && String(v).trim() !== '';
  }).length;
  return Math.round((filled / PROFILE_FIELDS.length) * 100);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnon = Deno.env.get("SUPABASE_ANON_KEY")!;

    const userClient = createClient(supabaseUrl, supabaseAnon, { global: { headers: { Authorization: authHeader } } });
    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await userClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims?.sub) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const userId = claimsData.claims.sub as string;

    // Optionally target another user via ?user_id=
    const url = new URL(req.url);
    const targetId = url.searchParams.get('user_id') || userId;
    const requestedLanguage = url.searchParams.get('lang') || 'en';
    const language = Object.hasOwn(SCORE_TEXT, requestedLanguage) ? requestedLanguage : 'en';
    const text = SCORE_TEXT[language];

    const admin = createClient(supabaseUrl, supabaseServiceKey);

    const [profileRes, levelRes, skillsRes, achRes, expRes, mediaRes, badgesRes, connRes, ratingsRes, postsRes, jobAppsRes, talentAppsRes] = await Promise.all([
      admin.from('profiles').select('*').eq('id', targetId).maybeSingle(),
      admin.from('user_levels').select('level, xp_total').eq('user_id', targetId).maybeSingle(),
      admin.from('user_skills').select('id', { count: 'exact', head: true }).eq('user_id', targetId),
      admin.from('talent_achievements').select('id', { count: 'exact', head: true }).eq('user_id', targetId),
      admin.from('talent_experiences').select('id', { count: 'exact', head: true }).eq('user_id', targetId),
      admin.from('talent_media').select('id', { count: 'exact', head: true }).eq('user_id', targetId),
      admin.from('profile_badges').select('badge_type').eq('user_id', targetId),
      admin.from('connections').select('id', { count: 'exact', head: true }).eq('user_id', targetId).eq('status', 'accepted'),
      admin.from('talent_ratings').select('rating', { count: 'exact' }).eq('talent_id', targetId),
      admin.from('posts').select('id', { count: 'exact', head: true }).eq('user_id', targetId),
      admin.from('job_applications').select('status').eq('applicant_id', targetId),
      admin.from('talent_request_applications').select('status').eq('applicant_id', targetId),
    ]);

    for (const result of [profileRes, levelRes, skillsRes, achRes, expRes, mediaRes, badgesRes, connRes, ratingsRes, postsRes, jobAppsRes, talentAppsRes]) {
      if (result.error) throw result.error;
    }
    const profile = profileRes.data;
    if (!profile) throw new Error('Profile not found');
    const completion = profileCompletion(profile);
    const skills = skillsRes.count || 0;
    const achievements = achRes.count || 0;
    const experiences = expRes.count || 0;
    const portfolio = mediaRes.count || 0;
    const verified = (badgesRes.data?.length || 0) > 0;
    const connections = connRes.count || 0;
    const ratingCount = ratingsRes.count || 0;
    const rating = Number(profile?.platform_rating) || 0;
    const posts = postsRes.count || 0;
    const acceptedOpps =
      (jobAppsRes.data || []).filter((a: any) => a.status === 'accepted').length +
      (talentAppsRes.data || []).filter((a: any) => a.status === 'accepted').length;
    const totalApps = (jobAppsRes.data?.length || 0) + (talentAppsRes.data?.length || 0);
    const level = levelRes.data?.level || 1;

    // Weighted breakdown (sum max = 100)
    const breakdown = {
      completion:     { score: Math.round(completion * 0.15), max: 15, label: text.labels.completion, value: `${completion}%` },
      skills:         { score: Math.min(skills, 10), max: 10, label: text.labels.skills, value: `${skills}` },
      achievements:   { score: Math.min(achievements * 2, 10), max: 10, label: text.labels.achievements, value: `${achievements}` },
      experiences:    { score: Math.min(experiences * 2, 10), max: 10, label: text.labels.experiences, value: `${experiences}` },
      portfolio:      { score: Math.min(portfolio, 15), max: 15, label: text.labels.portfolio, value: `${portfolio}` },
      verification:   { score: verified ? 10 : 0, max: 10, label: text.labels.verification, value: verified ? text.yes : text.no },
      recommendations:{ score: Math.min(Math.round(rating * (ratingCount > 0 ? 1.6 : 0)), 8), max: 8, label: text.labels.recommendations, value: rating ? `${rating.toFixed(1)}★ (${ratingCount})` : text.none },
      activity:       { score: Math.min(Math.round(posts * 0.5), 7), max: 7, label: text.labels.activity, value: `${posts} ${text.posts}` },
      connections:    { score: Math.min(Math.round(connections * 0.5), 8), max: 8, label: text.labels.connections, value: `${connections}` },
      opportunities:  { score: Math.min(acceptedOpps * 3, 7), max: 7, label: text.labels.opportunities, value: `${acceptedOpps}/${totalApps}` },
    };

    const total = Object.values(breakdown).reduce((s, b) => s + b.score, 0);

    // Tips
    const tips: { tip: string; gain: number; action_link?: string }[] = [];
    if (completion < 100) tips.push({ tip: fill(text.complete, { completion, gain: 15 - breakdown.completion.score }), gain: 15 - breakdown.completion.score, action_link: '/profile' });
    if (portfolio < 15) tips.push({ tip: fill(text.portfolioTip, { count: Math.max(3, 15 - portfolio) }), gain: Math.min(15 - portfolio, 15 - breakdown.portfolio.score), action_link: '/profile' });
    if (!verified) tips.push({ tip: text.verificationTip, gain: 10, action_link: '/verification' });
    if (skills < 10) tips.push({ tip: fill(text.skillsTip, { count: 10 - skills }), gain: 10 - skills, action_link: '/profile' });
    if (achievements < 5) tips.push({ tip: text.achievementsTip, gain: 10 - breakdown.achievements.score, action_link: '/profile' });
    if (experiences < 5) tips.push({ tip: text.experiencesTip, gain: 10 - breakdown.experiences.score, action_link: '/profile' });
    if (connections < 16) tips.push({ tip: text.connectionsTip, gain: 8 - breakdown.connections.score, action_link: '/yat-database' });
    if (ratingCount < 5) tips.push({ tip: text.recommendationsTip, gain: 8 - breakdown.recommendations.score, action_link: '/friends' });
    if (posts < 14) tips.push({ tip: text.activityTip, gain: 7 - breakdown.activity.score, action_link: '/feed' });

    const strengths = Object.values(breakdown).filter(b => b.score / b.max >= 0.7).map(b => b.label);
    const improvements = Object.values(breakdown).filter(b => b.score / b.max < 0.5).map(b => b.label);

    // Suggested initial token price (YAT Coin valuation) — 0..100 → $2..$50
    const suggestedTokenPrice = Math.round((2 + (total / 100) * 48) * 100) / 100;

    const next = tips.filter(t => t.gain > 0).sort((a, b) => b.gain - a.gain).slice(0, 3);
    const summary = total >= 80
      ? fill(text.excellent, { total })
      : `${fill(text.base, { total })} ${next[0]?.tip || ''} ${next[1] ? `${text.then}: ${next[1].tip}.` : ''}`.trim();

    return new Response(JSON.stringify({
      yat_score: total,
      profile_completion: completion,
      breakdown,
      strengths,
      improvements,
      tips,
      summary,
      suggested_token_price: suggestedTokenPrice,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error: any) {
    console.error("yat-score error", error);
    return new Response(JSON.stringify({ error: error.message || "Internal error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
