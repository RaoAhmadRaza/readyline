import "./home-screen.css";

const Shape = ({ width, tall = false }: { width: string; tall?: boolean }) => <span className="hs-shape" data-tall={tall || undefined} style={{ width }} />;

/** The page's outline while it loads: the usual cards in their usual sizes. */
export const HomeLoading = () => (
  <main className="hs-page hs-loading" aria-busy="true">
    <p role="status" className="sr-only">
      Loading your home screen
    </p>
    <div className="hs-in" aria-hidden="true">
      <div className="hs-date">
        <Shape width="min(420px, 80%)" />
      </div>
      <div className="hs-cards">
        <div className="hs-left">
          <div className="hs-card">
            <Shape width="64px" />
            <Shape width="min(380px, 90%)" tall />
            <div className="hs-tasks">
              {["44%", "52%", "40%"].map((width) => (
                <div key={width} className="hs-row hs-row-open">
                  <span className="hs-shape hs-shape-icon" />
                  <Shape width={width} />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="hs-right">
          <div className="hs-card">
            <Shape width="50%" tall />
            <span className="hs-shape hs-shape-switch" />
            {["88%", "72%", "80%", "64%"].map((width) => (
              <Shape key={width} width={width} />
            ))}
          </div>
        </div>
        <div className="hs-left">
          <div className="hs-card">
            <Shape width="46%" tall />
            <div className="hs-weak-list">
              {["70%", "82%", "76%", "64%"].map((width) => (
                <div key={width} className="hs-weak hs-weak-open hs-weak-check">
                  <Shape width={width} />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="hs-right">
          <div className="hs-card">
            <Shape width="30%" />
            <Shape width="76%" />
          </div>
        </div>
      </div>
    </div>
  </main>
);
