import { getDatabase, push, ref } from 'firebase/database';
import {
  ref as storageRef,
  getStorage,
  deleteObject,
  uploadBytes,
} from 'firebase/storage';
import {
  STORAGE_MEDIA_BASE_URL,
  STORAGE_RECIPE_IMAGES_FOLDER,
} from '../firebase';

export const deleteRecipeImage = (imageName: string) => {
  const storage = getStorage();
  const imageRef = storageRef(
    storage,
    `${STORAGE_RECIPE_IMAGES_FOLDER}/${imageName}`,
  );
  return deleteObject(imageRef);
};

export const uploadRecipeImage = (file: File) => {
  const storage = getStorage();
  const imageRef = storageRef(
    storage,
    `${STORAGE_RECIPE_IMAGES_FOLDER}/${file.name}`,
  );
  return uploadBytes(imageRef, file);
};

export const generateKey = (path: string) => {
  const db = getDatabase();
  const dbRef = ref(db, path);

  const generatedKey = push(dbRef).key;

  if (!generatedKey) {
    throw new Error(`Invalid ref path : ${path}`);
  }

  return generatedKey;
};

export const getRecipeImgUrl = (imageName: string) => {
  const imgPath = encodeURIComponent(
    `${STORAGE_RECIPE_IMAGES_FOLDER}/${imageName}`,
  );
  return `${STORAGE_MEDIA_BASE_URL}/${imgPath}?alt=media`;
};
