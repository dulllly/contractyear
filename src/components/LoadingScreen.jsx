function LoadingScreen() {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-5 bg-[#1a1a2e]">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-nba-blue opacity-40" />
        <div className="relative flex h-16 w-16 animate-pulse items-center justify-center rounded-full border-4 border-nba-red bg-nba-blue shadow-lg">
          <span className="text-lg font-black tracking-tighter text-white">CY</span>
        </div>
      </div>
      <p className="text-sm font-medium text-gray-300">Loading all 30 team rosters...</p>
    </div>
  );
}

export default LoadingScreen;
