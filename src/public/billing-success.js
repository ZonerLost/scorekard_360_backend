(function () {
  var metaEl = document.getElementById("billingMeta");
  var sessionId =
    metaEl && metaEl.dataset ? String(metaEl.dataset.sessionId || "") : "";
  var appUrl = metaEl && metaEl.dataset ? String(metaEl.dataset.appUrl || "/") : "/";

  if (!sessionId) return;

  var planLabelEl = document.getElementById("planLabel");
  var statusSpinner = document.getElementById("statusSpinner");
  var statusText = document.getElementById("statusText");
  var redirectNote = document.getElementById("redirectNote");
  var refreshBtn = document.getElementById("refreshBtn");

  function setSpinnerVisible(isVisible) {
    if (!statusSpinner) return;
    statusSpinner.style.display = isVisible ? "inline-block" : "none";
  }

  function setText(el, value) {
    if (!el) return;
    el.textContent = value;
  }

  function setPlanLabel(label) {
    if (!planLabelEl) return;
    if (!label) return;
    planLabelEl.textContent = label;
  }

  var toast = document.getElementById("toast");
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(function () {
      toast.classList.remove("show");
    }, 1500);
  }

  var copyBtn = document.getElementById("copyBtn");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      if (!sessionId) return;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(sessionId)
          .then(function () {
            showToast("Copied receipt reference");
          })
          .catch(function () {
            showToast("Copy failed");
          });
        return;
      }

      try {
        var ta = document.createElement("textarea");
        ta.value = sessionId;
        ta.setAttribute("readonly", "true");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        showToast("Copied receipt reference");
      } catch (e) {
        showToast("Copy not supported");
      }
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      window.location.reload();
    });
  }

  function isActivated(data) {
    var tier = data && data.tier;
    var sub = data && data.latestSubscriptionStatus;
    return sub === "active" || tier === "paid" || tier === "vip";
  }

  var startedAt = Date.now();
  var intervalMs = 2000;
  var timeoutMs = 15000;
  var pollTimer = null;
  var redirecting = false;

  function startRedirectCountdown() {
    if (redirecting) return;
    redirecting = true;

    var secondsLeft = 3;
    if (redirectNote) {
      redirectNote.style.display = "block";
      redirectNote.textContent = "Redirecting to the app in " + secondsLeft + "...";
    }

    var tick = function () {
      secondsLeft -= 1;
      if (secondsLeft <= 0) {
        window.location.href = appUrl || "/";
        return;
      }
      if (redirectNote) {
        redirectNote.textContent =
          "Redirecting to the app in " + secondsLeft + "...";
      }
      window.setTimeout(tick, 1000);
    };

    window.setTimeout(tick, 1000);
  }

  function onPending() {
    setSpinnerVisible(true);
    setText(statusText, "We're activating it, please wait...");
    if (refreshBtn) refreshBtn.style.display = "none";
    if (redirectNote) redirectNote.style.display = "none";
  }

  function onActive() {
    setSpinnerVisible(false);
    setText(statusText, "Your membership is active ✅");
    if (refreshBtn) refreshBtn.style.display = "none";
    startRedirectCountdown();
  }

  function onTimeout() {
    setSpinnerVisible(false);
    setText(
      statusText,
      "Payment received ✅. Membership is activating... Please refresh in a moment."
    );
    if (refreshBtn) refreshBtn.style.display = "inline-flex";
    if (redirectNote) redirectNote.style.display = "none";
  }

  function onError() {
    setSpinnerVisible(false);
    setText(statusText, "Payment completed . Membership will activate shortly.");
    if (refreshBtn) refreshBtn.style.display = "inline-flex";
    if (redirectNote) redirectNote.style.display = "none";
  }

  function pollOnce() {
    var url = "/billing/status?session_id=" + encodeURIComponent(sessionId);
    return fetch(url, { headers: { accept: "application/json" } })
      .then(function (r) {
        if (r.ok) return r.json();
        return r
          .json()
          .catch(function () {
            return null;
          })
          .then(function (j) {
            throw new Error((j && j.message) || "Status check failed");
          });
      })
      .then(function (data) {
        setPlanLabel(data && data.planLabel ? String(data.planLabel) : "");

        if (isActivated(data)) {
          if (pollTimer) window.clearInterval(pollTimer);
          onActive();
          return;
        }

        onPending();
      })
      .catch(function () {
        if (pollTimer) window.clearInterval(pollTimer);
        onError();
      });
  }

  pollOnce();
  pollTimer = window.setInterval(function () {
    if (Date.now() - startedAt > timeoutMs) {
      window.clearInterval(pollTimer);
      onTimeout();
      return;
    }
    pollOnce();
  }, intervalMs);
})();

