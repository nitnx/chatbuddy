// all calls to the backend go through apiRequest()
// it adds the token, and gets a new token if the old one expired

// send one fetch request with the token in the Authorization header
const sendRequest = async (url, method, body, token) => {
  const options = {
    method: method,
    headers: { "Content-Type": "application/json" },
  };
  if (token) {
    options.headers.Authorization = "Bearer " + token;
  }
  if (body) {
    options.body = JSON.stringify(body);
  }
  return await fetch(url, options);
};

// ask the server for a new access token using the refresh token
export const refreshAccessToken = async () => {
  const refreshToken = localStorage.getItem("refreshToken");
  if (!refreshToken) {
    return null;
  }

  try {
    const res = await sendRequest("/api/auth/refresh", "POST", { refreshToken: refreshToken }, null);
    if (!res.ok) {
      return null;
    }
    const data = await res.json();
    localStorage.setItem("accessToken", data.accessToken);
    return data.accessToken;
  } catch (err) {
    return null;
  }
};

// example: const data = await apiRequest("/api/chats");
// example: await apiRequest("/api/chats/group", "POST", { name, members });
export const apiRequest = async (url, method = "GET", body = null) => {
  let res;
  try {
    res = await sendRequest(url, method, body, localStorage.getItem("accessToken"));

    // access token expired: get a new one and try one more time
    if (res.status === 401 && localStorage.getItem("refreshToken") && !url.startsWith("/api/auth/")) {
      const newToken = await refreshAccessToken();
      if (newToken) {
        res = await sendRequest(url, method, body, newToken);
      }
    }
  } catch (err) {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  let data = {};
  try {
    data = await res.json();
  } catch (err) {
    data = {};
  }

  if (!res.ok) {
    throw new Error(data.message || "Something went wrong");
  }
  return data;
};
