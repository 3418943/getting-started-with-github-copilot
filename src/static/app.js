document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const renderedActivities = new Map();

  function renderParticipants(section, activityName, details, activityCard) {
    const content = section.querySelector(".participants-content");
    content.replaceChildren();

    if (details.participants.length === 0) {
      const emptyMessage = document.createElement("p");
      emptyMessage.textContent = "No participants yet. Be the first to sign up!";
      content.appendChild(emptyMessage);
      return;
    }

    const participantsList = document.createElement("ul");
    details.participants.forEach((participant) => {
      const listItem = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = participant;
      listItem.appendChild(name);

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "delete-participant";
      deleteButton.textContent = "×";
      deleteButton.setAttribute("aria-label", `Remove ${participant}`);
      deleteButton.title = "Remove participant";
      deleteButton.addEventListener("click", async () => {
        deleteButton.disabled = true;

        try {
          const response = await fetch(
            `/activities/${encodeURIComponent(activityName)}/participants?email=${encodeURIComponent(participant)}`,
            { method: "DELETE" }
          );
          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.detail || "Failed to remove participant.");
          }

          const participantIndex = details.participants.indexOf(participant);
          details.participants.splice(participantIndex, 1);
          activityCard.querySelector(".spots-left").textContent =
            details.max_participants - details.participants.length;
          renderParticipants(section, activityName, details, activityCard);
        } catch (error) {
          messageDiv.textContent =
            error instanceof Error ? error.message : "Failed to remove participant. Please try again.";
          messageDiv.className = "error";
          messageDiv.classList.remove("hidden");
          setTimeout(() => {
            messageDiv.classList.add("hidden");
          }, 5000);
          deleteButton.disabled = false;
          console.error("Error removing participant:", error);
        }
      });
      listItem.appendChild(deleteButton);
      participantsList.appendChild(listItem);
    });
    content.appendChild(participantsList);
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> <span class="spots-left">${spotsLeft}</span> spots left</p>
        `;

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants";

        const participantsLabel = document.createElement("p");
        const label = document.createElement("strong");
        label.textContent = "Participants:";
        participantsLabel.appendChild(label);
        participantsSection.appendChild(participantsLabel);

        const participantsContent = document.createElement("div");
        participantsContent.className = "participants-content";
        participantsSection.appendChild(participantsContent);

        activityCard.appendChild(participantsSection);
        renderParticipants(participantsSection, name, details, activityCard);
        activitiesList.appendChild(activityCard);
        renderedActivities.set(name, { details, participantsSection, activityCard });

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        const renderedActivity = renderedActivities.get(activity);
        if (renderedActivity) {
          const { details, participantsSection, activityCard } = renderedActivity;
          details.participants.push(email);
          activityCard.querySelector(".spots-left").textContent =
            details.max_participants - details.participants.length;
          renderParticipants(participantsSection, activity, details, activityCard);
        }

        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
