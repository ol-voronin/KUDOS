/**
 * Microsoft Clarity: хитмапи, записи сесій, «злі кліки» й мертві кліки.
 *
 * Вантажиться `lazyOnload`, тобто після того, як сторінка вже показалась, —
 * щоб не сповільнювати перший екран з реклами. Ідентифікатор перевіряється
 * до виклику, тож у рядок скрипта потрапляють лише літери й цифри.
 */
export function clarityInitScript(projectId: string): string {
  if (!/^[a-z0-9]{6,20}$/.test(projectId)) return '';
  return `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window,document,"clarity","script","${projectId}");`;
}
