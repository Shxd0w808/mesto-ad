import {
  createCardElement,
  deleteCard,
  updateLikeStatus,
} from "./components/card.js";
import {
  openModalWindow,
  closeModalWindow,
  setCloseModalWindowEventListeners,
} from "./components/modal.js";
import { enableValidation, clearValidation } from "./components/validation.js";
import {
  getUserInfo,
  getCardList,
  setUserInfo,
  setUserAvatar,
  addCard,
  removeCard,
  changeLikeCardStatus,
} from "./components/api.js";

const validationSettings = {
  formSelector: ".popup__form",
  inputSelector: ".popup__input",
  submitButtonSelector: ".popup__button",
  inactiveButtonClass: "popup__button_disabled",
  inputErrorClass: "popup__input_type_error",
  errorClass: "popup__error_visible",
};

const placesWrap = document.querySelector(".places__list");
const headerLogo = document.querySelector(".header__logo");

const profileFormModalWindow = document.querySelector(".popup_type_edit");
const profileForm = profileFormModalWindow.querySelector(".popup__form");
const profileTitleInput = profileForm.querySelector(".popup__input_type_name");
const profileDescriptionInput = profileForm.querySelector(
  ".popup__input_type_description"
);
const profileSubmitButton = profileForm.querySelector(".popup__button");

const cardFormModalWindow = document.querySelector(".popup_type_new-card");
const cardForm = cardFormModalWindow.querySelector(".popup__form");
const cardNameInput = cardForm.querySelector(".popup__input_type_card-name");
const cardLinkInput = cardForm.querySelector(".popup__input_type_url");
const cardSubmitButton = cardForm.querySelector(".popup__button");

const imageModalWindow = document.querySelector(".popup_type_image");
const imageElement = imageModalWindow.querySelector(".popup__image");
const imageCaption = imageModalWindow.querySelector(".popup__caption");

const openProfileFormButton = document.querySelector(".profile__edit-button");
const openCardFormButton = document.querySelector(".profile__add-button");

const profileTitle = document.querySelector(".profile__title");
const profileDescription = document.querySelector(".profile__description");
const profileAvatar = document.querySelector(".profile__image");

const avatarFormModalWindow = document.querySelector(".popup_type_edit-avatar");
const avatarForm = avatarFormModalWindow.querySelector(".popup__form");
const avatarInput = avatarForm.querySelector(".popup__input");
const avatarSubmitButton = avatarForm.querySelector(".popup__button");

const removeCardModalWindow = document.querySelector(".popup_type_remove-card");
const removeCardForm = removeCardModalWindow.querySelector(".popup__form");
const removeCardSubmitButton = removeCardForm.querySelector(".popup__button");

const cardInfoModalWindow = document.querySelector(".popup_type_info");
const cardInfoModalTitle = cardInfoModalWindow.querySelector(".popup__title");
const cardInfoModalInfoList = cardInfoModalWindow.querySelector(".popup__info");
const cardInfoModalText = cardInfoModalWindow.querySelector(".popup__text");
const cardInfoModalUserList = cardInfoModalWindow.querySelector(".popup__list");

const infoDefinitionTemplate = document.getElementById(
  "popup-info-definition-template"
).content;
const infoBadgeTemplate = document.getElementById(
  "popup-info-user-preview-template"
).content;

const allPopups = document.querySelectorAll(".popup");

let currentUserId = "";
let cardToDelete = null;

const renderLoading = (isLoading, buttonElement, defaultText, loadingText) => {
  buttonElement.textContent = isLoading ? loadingText : defaultText;
};

const formatDate = (date) => {
  return date.toLocaleDateString("ru-RU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const createInfoDefinition = (term, description) => {
  const item = infoDefinitionTemplate
    .querySelector(".popup__info-item")
    .cloneNode(true);
  item.querySelector(".popup__info-term").textContent = term;
  item.querySelector(".popup__info-description").textContent = description;
  return item;
};

const createInfoBadge = (text) => {
  const badge = infoBadgeTemplate
    .querySelector(".popup__list-item")
    .cloneNode(true);
  badge.textContent = text;
  return badge;
};

const handlePreviewPicture = ({ name, link }) => {
  imageElement.src = link;
  imageElement.alt = name;
  imageCaption.textContent = name;
  openModalWindow(imageModalWindow);
};

const handleLikeIcon = (cardId, likeButton, likeCountElement) => {
  const isLiked = likeButton.classList.contains("card__like-button_is-active");
  changeLikeCardStatus(cardId, isLiked)
    .then((updatedCard) => {
      updateLikeStatus(
        likeButton,
        likeCountElement,
        updatedCard.likes,
        currentUserId
      );
    })
    .catch((err) => {
      console.log(err);
    });
};

const handleDeleteCard = (cardId, cardElement) => {
  cardToDelete = { id: cardId, element: cardElement };
  openModalWindow(removeCardModalWindow);
};

const handleInfoClick = (cardId) => {
  getCardList()
    .then((cards) => {
      const cardData = cards.find((item) => item._id === cardId);
      if (!cardData) return;

      cardInfoModalTitle.textContent = "Информация о карточке";
      cardInfoModalInfoList.replaceChildren(
        createInfoDefinition("Описание:", cardData.name),
        createInfoDefinition(
          "Дата создания:",
          formatDate(new Date(cardData.createdAt))
        ),
        createInfoDefinition("Владелец:", cardData.owner.name),
        createInfoDefinition("Количество лайков:", cardData.likes.length)
      );

      cardInfoModalText.textContent =
        cardData.likes.length > 0 ? "Лайкнули:" : "";
      cardInfoModalUserList.replaceChildren(
        ...cardData.likes.map((user) => createInfoBadge(user.name))
      );

      openModalWindow(cardInfoModalWindow);
    })
    .catch((err) => {
      console.log(err);
    });
};

const handleLogoClick = () => {
  getCardList()
    .then((cards) => {
      const usersMap = new Map();
      const userLikesCount = new Map();
      let totalLikes = 0;

      cards.forEach((card) => {
        usersMap.set(card.owner._id, card.owner.name);
        totalLikes += card.likes.length;
        card.likes.forEach((user) => {
          usersMap.set(user._id, user.name);
          userLikesCount.set(
            user._id,
            (userLikesCount.get(user._id) || 0) + 1
          );
        });
      });

      let maxLikesFromOne = 0;
      let likesChampion = "—";
      userLikesCount.forEach((count, userId) => {
        if (count > maxLikesFromOne) {
          maxLikesFromOne = count;
          likesChampion = usersMap.get(userId);
        }
      });

      const popularCards = [...cards]
        .sort((a, b) => b.likes.length - a.likes.length)
        .slice(0, 5);

      cardInfoModalTitle.textContent = "Статистика карточек";
      cardInfoModalInfoList.replaceChildren(
        createInfoDefinition("Всего пользователей:", usersMap.size),
        createInfoDefinition("Всего лайков:", totalLikes),
        createInfoDefinition("Максимально лайков от одного:", maxLikesFromOne),
        createInfoDefinition("Чемпион лайков:", likesChampion)
      );

      cardInfoModalText.textContent =
        popularCards.length > 0 ? "Популярные карточки:" : "";
      cardInfoModalUserList.replaceChildren(
        ...popularCards.map((card) => createInfoBadge(card.name))
      );

      openModalWindow(cardInfoModalWindow);
    })
    .catch((err) => {
      console.log(err);
    });
};

const renderCard = (cardData) => {
  return createCardElement(cardData, currentUserId, {
    onPreviewPicture: handlePreviewPicture,
    onLikeIcon: handleLikeIcon,
    onDeleteCard: handleDeleteCard,
    onInfoClick: handleInfoClick,
  });
};

const handleProfileFormSubmit = (evt) => {
  evt.preventDefault();
  renderLoading(true, profileSubmitButton, "Сохранить", "Сохранение...");
  setUserInfo({
    name: profileTitleInput.value,
    about: profileDescriptionInput.value,
  })
    .then((userData) => {
      profileTitle.textContent = userData.name;
      profileDescription.textContent = userData.about;
      closeModalWindow(profileFormModalWindow);
    })
    .catch((err) => {
      console.log(err);
    })
    .finally(() => {
      renderLoading(false, profileSubmitButton, "Сохранить", "Сохранение...");
    });
};

const handleAvatarFormSubmit = (evt) => {
  evt.preventDefault();
  renderLoading(true, avatarSubmitButton, "Сохранить", "Сохранение...");
  setUserAvatar({
    avatar: avatarInput.value,
  })
    .then((userData) => {
      profileAvatar.style.backgroundImage = `url(${userData.avatar})`;
      avatarForm.reset();
      closeModalWindow(avatarFormModalWindow);
    })
    .catch((err) => {
      console.log(err);
    })
    .finally(() => {
      renderLoading(false, avatarSubmitButton, "Сохранить", "Сохранение...");
    });
};

const handleCardFormSubmit = (evt) => {
  evt.preventDefault();
  renderLoading(true, cardSubmitButton, "Создать", "Создание...");
  addCard({
    name: cardNameInput.value,
    link: cardLinkInput.value,
  })
    .then((newCard) => {
      placesWrap.prepend(renderCard(newCard));
      cardForm.reset();
      closeModalWindow(cardFormModalWindow);
    })
    .catch((err) => {
      console.log(err);
    })
    .finally(() => {
      renderLoading(false, cardSubmitButton, "Создать", "Создание...");
    });
};

const handleRemoveCardFormSubmit = (evt) => {
  evt.preventDefault();
  if (!cardToDelete) return;

  renderLoading(true, removeCardSubmitButton, "Да", "Удаление...");
  removeCard(cardToDelete.id)
    .then(() => {
      deleteCard(cardToDelete.element);
      cardToDelete = null;
      closeModalWindow(removeCardModalWindow);
    })
    .catch((err) => {
      console.log(err);
    })
    .finally(() => {
      renderLoading(false, removeCardSubmitButton, "Да", "Удаление...");
    });
};

profileForm.addEventListener("submit", handleProfileFormSubmit);
cardForm.addEventListener("submit", handleCardFormSubmit);
avatarForm.addEventListener("submit", handleAvatarFormSubmit);
removeCardForm.addEventListener("submit", handleRemoveCardFormSubmit);

headerLogo.addEventListener("click", handleLogoClick);

openProfileFormButton.addEventListener("click", () => {
  profileTitleInput.value = profileTitle.textContent;
  profileDescriptionInput.value = profileDescription.textContent;
  clearValidation(profileForm, validationSettings);
  openModalWindow(profileFormModalWindow);
});

profileAvatar.addEventListener("click", () => {
  avatarForm.reset();
  clearValidation(avatarForm, validationSettings);
  openModalWindow(avatarFormModalWindow);
});

openCardFormButton.addEventListener("click", () => {
  cardForm.reset();
  clearValidation(cardForm, validationSettings);
  openModalWindow(cardFormModalWindow);
});

allPopups.forEach((popup) => {
  setCloseModalWindowEventListeners(popup);
});

enableValidation(validationSettings);

Promise.all([getCardList(), getUserInfo()])
  .then(([cards, userData]) => {
    currentUserId = userData._id;
    profileTitle.textContent = userData.name;
    profileDescription.textContent = userData.about;
    profileAvatar.style.backgroundImage = `url(${userData.avatar})`;

    cards.forEach((cardData) => {
      placesWrap.append(renderCard(cardData));
    });
  })
  .catch((err) => {
    console.log(err);
  });
