export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 bg-navy-950 flex items-center justify-center z-50">
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gold-500 to-gold-400
                        flex items-center justify-center font-display text-3xl font-bold
                        text-navy-950 mx-auto mb-6 shadow-gold animate-pulse">E</div>
        <div className="text-white font-display text-xl mb-2">EnterpriseERP</div>
        <div className="flex gap-1 justify-center mt-4">
          {[0,1,2].map(i => (
            <div key={i} className="w-2 h-2 rounded-full bg-gold-500 animate-bounce"
                 style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
